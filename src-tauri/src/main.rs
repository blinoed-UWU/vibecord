// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use std::process::ExitCode;

use vibecord_lib::discord_rpc::verify_live_rpc;
use vibecord_lib::presets::builtin_presets;
use vibecord_lib::single_instance::{self, SingleInstanceResult};
use vibecord_lib::updater::{
    check_for_updates_from_url, download_and_install_update, releases_api_url,
};

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().collect();

    if args.iter().any(|a| a == "--version" || a == "-V") {
        println!("vibecord {}", env!("CARGO_PKG_VERSION"));
        return ExitCode::SUCCESS;
    }

    if args.iter().any(|a| a == "--verify-rpc") {
        let keep = args.iter().any(|a| a == "--keep");
        let preset = &builtin_presets()[0];
        match verify_live_rpc(&preset.activity, keep) {
            Ok(report) => {
                let output = serde_json::json!({
                    "ok": true,
                    "socket_path": report.socket_path,
                    "client_id": report.client_id,
                    "user": report.user,
                    "activity_accepted": report.activity_accepted,
                    "used_status_display_type": report.used_status_display_type,
                    "response_cmd": report.response_cmd,
                    "details": report.details,
                    "state": report.state,
                });
                println!("{}", serde_json::to_string_pretty(&output).unwrap_or_default());
                return if report.activity_accepted {
                    ExitCode::SUCCESS
                } else {
                    ExitCode::FAILURE
                };
            }
            Err(err) => {
                eprintln!("RPC verification failed: {err}");
                return ExitCode::FAILURE;
            }
        }
    }

    if let Some(pos) = args.iter().position(|a| a == "--test-self-update") {
        let Some(target_arg) = args.get(pos + 1) else {
            eprintln!("Usage: vibecord --test-self-update <target_binary_path> [simulated_version]");
            return ExitCode::FAILURE;
        };
        let simulated_ver = args.get(pos + 2).map(String::as_str).unwrap_or("0.9.0");
        let target_path = PathBuf::from(target_arg);

        let rt = match tokio::runtime::Runtime::new() {
            Ok(rt) => rt,
            Err(e) => {
                eprintln!("Tokio runtime error: {e}");
                return ExitCode::FAILURE;
            }
        };

        let res: anyhow::Result<()> = rt.block_on(async {
            let api = releases_api_url();
            let info = check_for_updates_from_url(
                &api,
                simulated_ver,
                std::env::consts::OS,
                std::env::consts::ARCH,
                false,
                Some(&target_path),
            )
            .await?;

            println!(
                "Update check: current={} latest={} available={} asset={:?}",
                info.current_version, info.latest_version, info.update_available, info.asset_name
            );
            if !info.update_available {
                anyhow::bail!("no update available relative to {simulated_ver}");
            }
            download_and_install_update(&info, Some(&target_path), |ev| {
                if ev.stage != "downloading" || ev.percent % 25 == 0 {
                    println!("[{} {}%] {}", ev.stage, ev.percent, ev.message);
                }
            })
            .await?;
            Ok(())
        });

        return match res {
            Ok(()) => ExitCode::SUCCESS,
            Err(err) => {
                eprintln!("Self-update test failed: {err:#}");
                ExitCode::FAILURE
            }
        };
    }

    let single_instance_guard = match single_instance::acquire() {
        SingleInstanceResult::Primary(guard) => guard,
        SingleInstanceResult::AlreadyRunning => return ExitCode::SUCCESS,
    };

    let start_minimized = args.iter().any(|a| a == "--minimized");
    vibecord_lib::run(start_minimized, single_instance_guard);
    ExitCode::SUCCESS
}

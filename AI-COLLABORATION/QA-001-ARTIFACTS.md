# Browser artifact configuration

Page tests write artifacts to a unique `spore2-browser-*` directory per test process. With no override the parent directory is Node's `os.tmpdir()`. Set the process-local `BROWSER_ARTIFACT_DIR` to an existing writable directory for durable evidence. Quote the directory in shell commands if it contains spaces.

The standard runner writes each page test's exit status, signal, spawn error, stdout and stderr to a separate log when the override is set. Child logs record the directories containing screenshots or save exports. The runner retains these files. Review artifacts before publishing, especially save exports. Direct `tests/serve.js` runs can capture console output through shell redirection. The legacy `P` filename prefix in `v_frame2.js` takes precedence for that test's screenshots.

The artifact regression is registered in quick, full and stress. Run it alone with `node tests/run.js --only t_browser_artifacts`.

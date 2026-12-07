# Abacus archive — packet: ssa-windows-618c998

Source branch: `abacus/ssa-windows-618c998`
Source SHA: `cb3ebfd5463b514287d30363501c472c94467479`
Source path: `tests/evidence/system-step-atomicity-001/windows/618c998/`
Files: 53 copied (this PACKET.md is added by the archive, not copied)

Final Windows pin before the SSA-Q04 merge. Tier 58/59 with every SSA entry green at both widths; v_stepclock 5/5 with the SC_PLANT=race control failing as required; s1_seam 5/5 against main 1/5. Includes logs/idle/, the idle-host discriminator under AUD-D243 Rule A that closed v_shape as pre-existing (main failed 3 of 5 at 16-27% CPU), plus the pre-window CPU baseline.

## Files (sha256)

| path | sha256 |
|---|---|
| `COMMANDS.txt` | `99d20b6bb9bfdd2011ac9c63d9af50fa786cc35d4fcbe74b32dbd8104c856f7b` |
| `HOST-PROVENANCE.txt` | `2f6b7fbc7b1a1270528fdc6d3f65053c41dcb0302fb94b4dc97ecd1b584ea46f` |
| `REPORT.md` | `c9023e373c251818c2cea6d3a5a41668364cf4a8dd75ec2ef445c2885fcd8dad` |
| `V_SHAPE-IDLE-DISCRIMINATOR.md` | `ef23f87b678cae79a76b0f5f053f67749ea2e9674af25435390b073658e4d0a4` |
| `logs/full-page-tier.log` | `727ac8bf205079f0e6e9ccbceddd262fd04fa61b68ec9e70fcaf9dda37befcaf` |
| `logs/idle/BLOCK-A-cpu.txt` | `bc61f575cbb948275d0a59b6a17460d003f9e7640ae89dbc6b5c4b8275cda300` |
| `logs/idle/BLOCK-A-pre.txt` | `2806c983f169d285eb8dba76daabd718a63bd3e1522f292095491a148797069c` |
| `logs/idle/BLOCK-B-cpu.txt` | `079f81655a78eb1e9e86c0078511155f2a112ff1a9c6edc710b02cf2b38da210` |
| `logs/idle/BLOCK-B-pre.txt` | `7c403e17da3b9694dc9b9800f7ec579264fbd7e8d19e2effca4dd77ae62e5000` |
| `logs/idle/BLOCK-C-pre.txt` | `8fdba8e07582aec2a736432833d8b180c600c62efe9ede3c22084a3ac47b8b15` |
| `logs/idle/BLOCK-D-pre.txt` | `cc57399a37f836fd960d3be52201f12b8981d2b11fec7f31b646f7ed6b216caf` |
| `logs/idle/CPU-BEFORE.txt` | `68d3607ffed9f2d1c8018aee8a0a51e7b74505030a40a8f3a22640cd9f292e86` |
| `logs/idle/v_shape-desktop-618c998-1.log` | `2efdd0aaf92b7a2b8a3a9cd2a0684ec428bfde7dd6535839d0dbfbe0d953f790` |
| `logs/idle/v_shape-desktop-618c998-2.log` | `eb9982522bcd7ea0d11c04b85ce3ae0f714f91a21ab3619ff94c2790c49058e8` |
| `logs/idle/v_shape-desktop-618c998-3.log` | `be8b00a81ec364d59ed8ca480cc26c97b04757e9070bcc66111503803b1f6016` |
| `logs/idle/v_shape-desktop-618c998-4.log` | `8ddf72676eb0c3bc4a40f1c04bbe9b9088e44ce0731dfbb27b6e5e1e1081408f` |
| `logs/idle/v_shape-desktop-618c998-5.log` | `3a6fca28ce3b874f6e7dd14a4f65e31aeabf1a09a522e4c1ebc20dffe15a5bc8` |
| `logs/idle/v_shape-desktop-main6e59313-1.log` | `98494b1ed12badce116c03a4fc2b75572912589a96e621d99b3ded838eeb3e46` |
| `logs/idle/v_shape-desktop-main6e59313-2.log` | `fea117f15854c53bcb40f4741194841c0a10aee9a634427df09795045135bbe0` |
| `logs/idle/v_shape-desktop-main6e59313-3.log` | `51c97b202186bebe3df2bd0801f21c6c43c6f62177b67d4d40ca2cb3f2e4ff9c` |
| `logs/idle/v_shape-desktop-main6e59313-4.log` | `530bb5ec83804d8cae81e5cc26e0411909541f9063efc199a978e8f249039ba9` |
| `logs/idle/v_shape-desktop-main6e59313-5.log` | `158990393e16cb3644d3ad5a00476daf9351db16f0d859ecbb649e0852fee658` |
| `logs/idle/v_shape-phone-618c998-1.log` | `f912f1628642f255e68512eab18795589f892d7a4f8bc677eccadf791420307f` |
| `logs/idle/v_shape-phone-618c998-2.log` | `91017ee04c39fce1e97a6342a25deea5dd4fd87c9a3e54e8e9e21a509335e227` |
| `logs/idle/v_shape-phone-618c998-3.log` | `0977ee5b8a18b0475e4f9c0fcb6654e9591fc40f929cddaa2cefc749d12e6d59` |
| `logs/idle/v_shape-phone-main6e59313-1.log` | `98931b37ba44b85730add68ab0b05e5db87ecfeb0ad4578f0bb5ee3306a09490` |
| `logs/idle/v_shape-phone-main6e59313-2.log` | `46d93d7c544db4772e7fd30ff5c55724d56c01ace5787da016583b40fa518229` |
| `logs/idle/v_shape-phone-main6e59313-3.log` | `b7de33299fcd81dcef587e8728bcd5828aadd1792ea85777ba93130f679d62af` |
| `logs/s1_seam-main6e59313-1.log` | `7d41c4cc0cca1e66106ee7cc2a9099eb23b8b90779c700fa69b2e7b156ae504c` |
| `logs/s1_seam-main6e59313-2.log` | `69cd32a3e4ac9b64181691d9b612d4b9041da9731162ca831cf5342a5ce83f9e` |
| `logs/s1_seam-main6e59313-3.log` | `cf78717c556bd20b75c603522bbfc9e83052bc7e7e71d9c5878749ba3f0e7919` |
| `logs/s1_seam-main6e59313-4.log` | `be772ae249bd09113ba3604f4fe436ee8fbe4f39ef48179c48c38b79fc53c4c6` |
| `logs/s1_seam-main6e59313-5.log` | `89424ca2e1220a7bfa226a3c73ba80d565d3ea42a7f5f5b8f73809bc117339bd` |
| `logs/s1_seam-phone-1.log` | `15f61c18348c16fa918a7df30914b6ce40d1eeac495fc8d2ab561a553053a173` |
| `logs/s1_seam-phone-2.log` | `add8ce37365878004299c8b1dc7dac2973f93425602dd221b6d93539ac3a9b11` |
| `logs/s1_seam-phone-3.log` | `1fa8c83c155aa923455a1c0d94ebc8042934936239bb7d007a99a4f5c8edbdbb` |
| `logs/s1_seam-phone-4.log` | `b5788292a55a5a0397d071af4ce5c049ea0779b59ffd3625c3fc829beeebf50a` |
| `logs/s1_seam-phone-5.log` | `6e3fd5ed0c756c443a976faf755a2a4c5c4199933554bedb4c38df413cd05821` |
| `logs/v_ssa_guard-desktop.log` | `602f937c6914a430917ff89c1e7ad2bab6f3fc2732851524b1c98e5dec32cebb` |
| `logs/v_ssa_guard-phone.log` | `1bafd8603eb78274234c9fc5f0a764890221711cae8a771b56e704fcdd2080da` |
| `logs/v_ssa_st-desktop.log` | `68eb9f7407e2341473059648fffaa39d92bd66086b8e74fed8da45028077cc1c` |
| `logs/v_ssa_st-phone.log` | `9a9ef6c9680c3b7bc42b9ddd06c1bb9045ae7fe1d0be9764809fb86c09e0c6c7` |
| `logs/v_stepclock-main6e59313-1.log` | `bb818f36cb14a1d814c79bad32f81a17642f86ac28c1264e19e42521d848fa62` |
| `logs/v_stepclock-main6e59313-2.log` | `948f81fea2807434853089de53977f8f7e4c999be3f8d35de443960ff8e49000` |
| `logs/v_stepclock-main6e59313-3.log` | `bb818f36cb14a1d814c79bad32f81a17642f86ac28c1264e19e42521d848fa62` |
| `logs/v_stepclock-main6e59313-4.log` | `bb818f36cb14a1d814c79bad32f81a17642f86ac28c1264e19e42521d848fa62` |
| `logs/v_stepclock-main6e59313-5.log` | `bb818f36cb14a1d814c79bad32f81a17642f86ac28c1264e19e42521d848fa62` |
| `logs/v_stepclock-phone-1.log` | `c062b60fccaa8ad9ad82984017f0be561842aba9de2242602a1a3615b68c9d24` |
| `logs/v_stepclock-phone-2.log` | `c062b60fccaa8ad9ad82984017f0be561842aba9de2242602a1a3615b68c9d24` |
| `logs/v_stepclock-phone-3.log` | `c062b60fccaa8ad9ad82984017f0be561842aba9de2242602a1a3615b68c9d24` |
| `logs/v_stepclock-phone-4.log` | `c062b60fccaa8ad9ad82984017f0be561842aba9de2242602a1a3615b68c9d24` |
| `logs/v_stepclock-phone-5.log` | `c062b60fccaa8ad9ad82984017f0be561842aba9de2242602a1a3615b68c9d24` |
| `logs/v_stepclock-phone-race.log` | `cd372c06bde32ccccb6f86d3c5852b8565f1ff48cbb5b9df947ac66e626e5fa8` |

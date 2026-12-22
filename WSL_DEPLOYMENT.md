# WSL2 部署与验证指南

更新时间：2026-12-23

本文记录在 Windows 本机 **WSL2 + Ubuntu 22.04 + WSLg** 中部署 `spark_sim_ws` 的要求、步骤、验证结果和常见问题。通用环境要求与包结构见 [README.md](README.md)。

## 1. 适用范围与已验证环境

本指南适用于只运行 Gazebo Classic 仿真与 ROS 2 SLAM，不连接 Spark 实机硬件。

本次实际验证环境：

```text
Windows 本机 WSL（WSL2）
Ubuntu 22.04.5 LTS
ROS 2 Humble
Gazebo Classic 11.10.2
WSLg：DISPLAY=:0、WAYLAND_DISPLAY=wayland-0
OpenGL：Mesa 23.2.1，WSLg D3D12 硬件加速
工作区：/root/spark_sim_ws（/root 为本次 WSL 默认用户）
```

## 2. 前置要求

### 2.1 Windows 与 WSLg

- 使用 **WSL2**，不要使用 WSL1。可在 Windows PowerShell 中检查：

  ```powershell
  wsl --status
  wsl --list --verbose
  ```

- 建议在 WSL 内执行 `glxinfo -B`，确认能打开显示且 OpenGL 可用。若缺少 `glxinfo`，可先安装 `mesa-utils`：

  ```bash
  sudo apt-get update
  sudo apt-get install -y mesa-utils
  glxinfo -B | head -n 15
  ```

- `gui:=false rviz:=false teleop:=false` 会关闭 Gazebo GUI、RViz 和 teleop 终端，但 `gzserver` 仍会加载教室 world 中的相机传感器并初始化渲染。因此 WSL 中仍建议保持 **WSLg/可用的 OpenGL 环境**，不要在没有显示服务的纯服务器会话中直接运行。

### 2.2 WSL 内的软件

WSL 内需要先具备：

```text
Ubuntu 22.04
ROS 2 Humble（/opt/ros/humble/setup.bash 存在）
Gazebo Classic 11（脚本将安装 gazebo 11，不是 Gazebo Sim / gz-sim）
git、curl、apt-get、colcon、rosdep
可用的 sudo，或直接以 root 运行
```

ROS 2 Humble 需按官方方式先安装并配置好 apt 源；仓库脚本负责安装本项目的其余依赖，不会安装整套 ROS 2。

### 2.3 网络与仓库访问

- `install_deps.sh` 和 `bootstrap.sh` 会访问 apt 源、ROS 源、`raw.githubusercontent.com`（`rosdep update`）和 GitHub。
- 仓库 `howe12/spark_sim_ws` 初始为 **private**。新 WSL 中没有 Windows Git 的登录态，需在 WSL 内单独完成认证：
  - 使用 GitHub CLI：在 WSL 内安装 `gh`，运行 `gh auth login`，再 `git clone`；或
  - 使用 SSH：在 WSL 内生成密钥、把公钥添加到 GitHub，再用 SSH 地址克隆；或
  - 仅在 Windows 已有凭据时，用 Windows 端克隆后导出 `git bundle`，再导入 WSL（见 3.2）。

不要把 GitHub token 写入脚本、命令历史或仓库文件。

## 3. 获取仓库

### 3.1 在 WSL 内直接克隆（推荐）

在 WSL 终端中完成 GitHub 认证后：

```bash
git clone https://github.com/howe12/spark_sim_ws.git ~/spark_sim_ws
cd ~/spark_sim_ws
git status --short --branch
```

本次部署可以访问时，远端 `main` 的起始提交为：

```text
2cbcb056cedfe94d760af660d1adeba51a1bbaa0  Add minimal Spark Gazebo simulation workspace
```

### 3.2 可选：复用 Windows 已有凭据导入私有仓库

本次部署的 WSL 内没有 GitHub 凭据，而 Windows Git 已保存 howe12 的登录态，因此使用了本地 `git bundle` 导入，不在 WSL 中保存 token。此法导入后，后续在 WSL 内 `git push/pull` 仍需另外配置 WSL 认证。

Windows PowerShell 示例：

```powershell
$boot = Join-Path $env:TEMP "spark_sim_ws_bundle"
git clone --branch main https://github.com/howe12/spark_sim_ws.git "$boot\repo"
git -C "$boot\repo" bundle create "$boot\spark_sim_ws.bundle" --all
$win = ("$boot\spark_sim_ws.bundle" -replace '\\','/')
$wsl = (wsl -d Ubuntu-22.04 -- wslpath -u $win).Trim()
wsl -d Ubuntu-22.04 -- cp "$wsl" /tmp/spark_sim_ws.bundle
```

然后在 WSL 中：

```bash
git clone /tmp/spark_sim_ws.bundle ~/spark_sim_ws
cd ~/spark_sim_ws
git remote set-url origin https://github.com/howe12/spark_sim_ws.git
rm -f /tmp/spark_sim_ws.bundle
git log -1 --oneline
```

> 执行前先确认 `$boot` 和 WSL 目标路径不存在，避免覆盖已有目录。

## 4. 安装依赖与构建

在 WSL 终端中执行：

```bash
cd ~/spark_sim_ws

# 1) 安装 Gazebo Classic 11、gazebo_ros、Nav2、SLAM Toolbox 等
bash scripts/install_deps.sh

# 2) 仅首次初始化 rosdep（普通用户执行 rosdep init 时使用 sudo）
rosdep init
rosdep update

# 3) rosdep 补齐 package.xml 依赖并编译 4 个包
bash scripts/bootstrap.sh
```

说明：

- `install_deps.sh` 最终应输出 `OK: gazebo_ros`、`OK: gazebo_plugins`、`OK: nav2_bringup`、`OK: slam_toolbox`、`OK: teleop_twist_keyboard`、`OK: gzserver` 和 `== done`。
- 首次运行 `rosdep init` 时，如果 `/etc/ros/rosdep/sources.list.d/20-default.list` 已存在，可跳过初始化，只执行 `rosdep update`。
- `bootstrap.sh` 会运行 `rosdep install --from-paths src --ignore-src -r -y`，因此会补齐 `xacro`、`rtabmap_ros` 等项目依赖，再执行 `colcon build --symlink-install`。
- 成功时末尾应包含：

  ```text
  Summary: 4 packages finished
  ```

  4 个包是 `realsense2_description`、`spark_description`、`spark_nav_planner`、`spark_gazebo`。
- 脚本需要在 bash 下运行。本次已修复 ROS setup 脚本与 `set -u` 不兼容导致的 `unbound variable` 退出，直接按上面命令执行即可。

### 4.1 可选：安装 teleop 终端并启动用户态 D-Bus

只有使用默认 `teleop:=true` 才需要本节；无界面/无 teleop 验证可跳过。

```bash
sudo apt-get install -y gnome-terminal
```

WSL 默认可能没有运行用户态 D-Bus。本次环境已有 `DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/0/bus`，但对应 socket 不存在，`gnome-terminal` 会报：

```text
Error constructing proxy for org.gnome.Terminal:/org/gnome/Terminal/Factory0: Could not connect: No such file or directory
```

在当前 WSL 会话中启动一次会话总线即可（root 的 UID 为 0；普通用户把 `/run/user/0` 换成 `/run/user/$(id -u)`）：

```bash
mkdir -p "/run/user/$(id -u)"
dbus-daemon --session --address="unix:path=/run/user/$(id -u)/bus" --fork --print-pid
```

本次启动后已验证 `gnome-terminal-server` 与 `teleop_twist_keyboard` 均能保持运行。该 D-Bus 进程是手工启动的，**WSL 重启后不会自动保留**；若之后不需要 teleop 终端，启动仿真时加 `teleop:=false` 最简单。

### 4.2 可选：加速 ROS apt 下载

本次直连 `packages.ros.org` 下载大量 `rtabmap` 依赖时非常慢，因此把 ROS apt 源切换到中科大镜像，并保留原配置备份：

```bash
sudo cp -n /etc/apt/sources.list.d/ros2.list /etc/apt/sources.list.d/ros2.list.bak-spark-deploy
sudo sed -i 's#http://packages.ros.org/ros2/ubuntu#https://mirrors.ustc.edu.cn/ros2/ubuntu#' /etc/apt/sources.list.d/ros2.list
sudo apt-get update
```

这是可选的网络优化；如何取舍第三方镜像由使用者自行决定。需要恢复官方源时，用备份文件覆盖回来并重新 `apt-get update`。

## 5. 启动方式

以下命令均在 WSL 内执行。打开新的 WSL 终端后，先加载 ROS 2 与工作区：

```bash
cd ~/spark_sim_ws
source /opt/ros/humble/setup.bash
source install/setup.bash
```

### 5.1 完整 GUI 仿真

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py
```

默认启动教室 world、Gazebo GUI、RViz 和 teleop 终端。需要 WSLg；若尚未配置用户态 D-Bus 或没有 `gnome-terminal`，改用：

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py teleop:=false
```

### 5.2 无界面轻量仿真（推荐用于验收）

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py \
  gui:=false rviz:=false teleop:=false
```

### 5.3 仿真 + SLAM（无界面）

```bash
ros2 launch spark_gazebo slam_2d_with_sim.launch.py \
  gui:=false slam_rviz:=false teleop:=false
```

默认会打开 SLAM RViz 和 teleop，需要 WSLg 与用户态 D-Bus。

### 5.4 运行检查

另开一个已 source 的 WSL 终端：

```bash
ros2 topic list | grep -E '/(clock|scan|odom|imu)'
ros2 topic hz /scan
ros2 topic hz /odom
ros2 node list | grep -E 'gazebo|robot_state|diff_drive|laserscan'
```

SLAM 运行时还应有 `/map`：

```bash
ros2 topic info /map --verbose
ros2 topic echo /map --once --field info
```

## 6. 本次 WSL2 验证结果

完整记录见 [VALIDATION.md](VALIDATION.md)。

```text
[x] install_deps.sh 退出码 0，gazebo_ros / gazebo_plugins / gzserver 校验通过
[x] rosdep update 成功，bootstrap.sh 退出码 0
[x] colcon build：4 packages finished
[x] 无界面启动：/scan 约 11.9 Hz，/odom 约 49.9 Hz，/clock 正常推进
[x] /scan 有实际激光数据（range_max=12.0），/odom 有位姿数据
[x] GUI 启动（gui:=true rviz:=true teleop:=false）：gzserver、gzclient、rviz2 保持运行
[x] slam_2d_with_sim（gui:=false slam_rviz:=false teleop:=false）：/slam_toolbox 启动
[x] /map：138×124，分辨率 0.05 m，occupied=198，free=3529，unknown=13385
[x] 配置用户态 D-Bus 后，teleop 终端成功启动 teleop_twist_keyboard
```

本次未做端到端验证的内容：

```text
[ ] Nav2 四点导航
[ ] camera:=true 的 D435 深度相机仿真
[ ] Cartographer / RTAB-Map 实际建图运行
```

## 7. 常见问题与修复

### 7.1 `AMENT_TRACE_SETUP_FILES: unbound variable` 或 `AMENT_PYTHON_EXECUTABLE: unbound variable`

原因：Humble 的 `/opt/ros/humble/setup.bash` 及其链式 setup 脚本不能在 bash `set -u` 下直接 source。修复：

- `scripts/install_deps.sh` 仅使用 `set -eo pipefail`；
- `scripts/bootstrap.sh` 在 `source /opt/ros/humble/setup.bash` 前后临时 `set +u` / `set -u`。

### 7.2 Gazebo 卡在 `Getting models from[http://models.gazebosim.org/]`

症状：`gzserver` 已启动，但 `/spawn_entity` 长时间不可用，日志出现等待模型数据库或 `spawn_entity` 超时。

原因与修复：

- 原 launch 只把 `spark_gazebo/models` 放进 `GAZEBO_MODEL_PATH`，漏掉了系统目录 `/usr/share/gazebo-11/models`，导致 `model://sun` 等找不到；
- 机器人 URDF 使用 `package://spark_description/...` 与 `package://realsense2_description/...`，原 `spawn_entity.py` 未传 `-package_to_model`，Gazebo 无法解析并尝试联网查找模型；
- 现在 `src/spark_gazebo/launch/spark_gazebo.launch.py` 已把系统模型目录、`spark_description` 与 `realsense2_description` 的 share 父目录加入 `GAZEBO_MODEL_PATH`，并为 `spawn_entity.py` 传入 `-package_to_model`。默认教室 world 不再依赖在线模型库。

如果仍看到旧的 `Getting models from` 长时间等待，先确认运行的是更新后的 launch（`--symlink-install` 下修改源码立即生效；非 symlink 安装需重新 `colcon build --symlink-install`）。

### 7.3 `spawn_entity` 出现 `failed to send response ... (timeout)` 警告

本次无界面测试中偶发该 gzserver 告警；实体仍能生成，`/odom`、`/scan`、`/imu_data` 均正常发布。以 topic 与插件节点是否出现为准，该警告不阻塞仿真。

### 7.4 `gnome-terminal` 无法启动或 teleop 窗口不出现

见 4.1：安装 `gnome-terminal` 并启动当前 WSL 会话的用户态 D-Bus；或直接使用 `teleop:=false`。WSL 重启后需要重新启动 D-Bus。

### 7.5 其他说明

- `robot_state_publisher` 会提示 `base_footprint has an inertia specified ... KDL does not support a root link with an inertia`，这是 URDF 根链接警告，本次不影响机器人与仿真启动。
- 本次在 WSL2 中 `gzserver` 正常工作，不代表此前 Spark 设备上的 `gzserver exit code -11` 已定位；那是独立的目标机图形/渲染环境问题，仍需在 Spark 上单独排查。

#!/usr/bin/env bash
set -euo pipefail

WS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ROS_SETUP="/opt/ros/humble/setup.bash"

if [ ! -f "$ROS_SETUP" ]; then
  echo "ERROR: 找不到 ROS 2 Humble: $ROS_SETUP" >&2
  echo "请先安装 Ubuntu 22.04 + ROS 2 Humble。" >&2
  exit 1
fi

set +u
source "$ROS_SETUP"
set -u

echo "== workspace: $WS_DIR"
echo "== distro: ${ROS_DISTRO:-unknown}"

if [ "${SKIP_ROSDEP:-0}" != "1" ]; then
  echo "== rosdep install"
  rosdep install --from-paths "$WS_DIR/src" --ignore-src -r -y
else
  echo "== skip rosdep (SKIP_ROSDEP=1)"
fi

missing=0
for pkg in gazebo_ros gazebo_plugins nav2_bringup slam_toolbox teleop_twist_keyboard; do
  if ! ros2 pkg prefix "$pkg" >/dev/null 2>&1; then
    echo "MISSING: $pkg" >&2
    missing=1
  fi
done
if ! command -v gzserver >/dev/null 2>&1; then
  echo "MISSING: gzserver (install gazebo)" >&2
  missing=1
fi
if [ "$missing" != "0" ]; then
  echo "有依赖缺失；请先安装依赖，或设置 SKIP_ROSDEP=0 重新运行。" >&2
  exit 1
fi

cd "$WS_DIR"
echo "== colcon build"
colcon build --symlink-install

echo
echo "== done"
echo "source $WS_DIR/install/setup.bash"
echo "ros2 launch spark_gazebo spark_gazebo.launch.py"
echo "ros2 launch spark_gazebo slam_2d_with_sim.launch.py"

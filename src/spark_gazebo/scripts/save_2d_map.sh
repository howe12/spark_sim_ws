#!/bin/bash
# Save the current /map (OccupancyGrid) to a PGM + YAML pair.
# Run this BEFORE stopping slam_toolbox (Ctrl-C), otherwise /map disappears.
set -euo pipefail

usage() {
  echo "Usage: ros2 run spark_gazebo save_2d_map.sh [MAP_DIR] [NAME]"
  echo "  MAP_DIR  default: <workspace>/maps (or \$SPARK_SIM_WS/maps)"
  echo "  NAME     default: classroom_slam"
  echo "Example: ros2 run spark_gazebo save_2d_map.sh ~/spark_sim_ws/maps classroom_2d"
}

if [ "${1:-}" = "-h" ] || [ "${1:-}" = "--help" ]; then
  usage
  exit 0
fi

WORKSPACE="${SPARK_SIM_WS:-}"
if [ -z "$WORKSPACE" ]; then
  if [ -f "$PWD/src/spark_gazebo/package.xml" ]; then
    WORKSPACE="$PWD"
  elif [ -f "$HOME/spark_sim_ws/src/spark_gazebo/package.xml" ]; then
    WORKSPACE="$HOME/spark_sim_ws"
  else
    WORKSPACE="$PWD"
  fi
fi

MAP_DIR="${1:-$WORKSPACE/maps}"
NAME="${2:-classroom_slam}"

if ! command -v ros2 >/dev/null 2>&1; then
  echo "ERROR: ros2 not found; source /opt/ros/humble/setup.bash first" >&2
  exit 1
fi

mkdir -p "$MAP_DIR"
echo "Saving /map to $MAP_DIR/$NAME.{pgm,yaml} (SLAM must still be running)"
ros2 run nav2_map_server map_saver_cli -f "$MAP_DIR/$NAME" -t /map
echo "saved: $MAP_DIR/$NAME.pgm / .yaml"

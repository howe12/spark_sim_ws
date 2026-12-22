#!/usr/bin/env bash
# Install Ubuntu/ROS 2 dependencies for spark_sim_ws.
# Requires sudo unless run as root.

set -euo pipefail

WITH_RTABMAP=0
DRY_RUN=0

usage() {
  cat <<'EOF'
Usage: bash scripts/install_deps.sh [options]

Options:
  --with-rtabmap   Also install ros-humble-rtabmap-ros
  --dry-run        Print the apt command without running it
  -h, --help       Show this help

Ubuntu 22.04 + ROS 2 Humble is required.
EOF
}

for arg in "$@"; do
  case "$arg" in
    --with-rtabmap) WITH_RTABMAP=1 ;;
    --dry-run) DRY_RUN=1 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; usage; exit 2 ;;
  esac
done

if [ "$(id -u)" -eq 0 ]; then
  SUDO=""
else
  SUDO="sudo"
fi

if ! command -v apt-get >/dev/null 2>&1; then
  echo "ERROR: apt-get not found; this script is for Ubuntu." >&2
  exit 1
fi

PACKAGES=(
  gazebo
  ros-humble-gazebo-ros-pkgs
  ros-humble-gazebo-plugins
  ros-humble-teleop-twist-keyboard
  ros-humble-nav2-bringup
  ros-humble-slam-toolbox
  ros-humble-cartographer-ros
)

if [ "$WITH_RTABMAP" -eq 1 ]; then
  PACKAGES+=(ros-humble-rtabmap-ros)
fi

echo "== apt packages"
printf '  %s\n' "${PACKAGES[@]}"

if [ "$DRY_RUN" -eq 1 ]; then
  echo "== dry run:"
  echo "$SUDO apt-get update"
  echo "$SUDO apt-get install -y ${PACKAGES[*]}"
  exit 0
fi

echo "== apt-get update"
$SUDO apt-get update
echo "== apt-get install"
$SUDO apt-get install -y "${PACKAGES[@]}"

echo
echo "== verify"
# shellcheck disable=SC1091
if [ -f /opt/ros/humble/setup.bash ]; then
  source /opt/ros/humble/setup.bash
  for pkg in gazebo_ros gazebo_plugins nav2_bringup slam_toolbox teleop_twist_keyboard; do
    if ros2 pkg prefix "$pkg" >/dev/null 2>&1; then
      echo "OK: $pkg"
    else
      echo "MISSING after install: $pkg" >&2
      exit 1
    fi
  done
  command -v gzserver >/dev/null 2>&1 && echo "OK: gzserver" || {
    echo "MISSING after install: gzserver" >&2
    exit 1
  }
else
  echo "WARNING: /opt/ros/humble/setup.bash not found; install ROS 2 Humble first" >&2
fi

echo "== done"

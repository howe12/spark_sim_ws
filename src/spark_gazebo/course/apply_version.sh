#!/bin/bash
set -e

VERSION="${1:-}"
PKG_DIR="$(cd "$(dirname "$0")/.." && pwd)"
WS_DIR="$(cd "$PKG_DIR/../.." && pwd)"
COURSE_DIR="$PKG_DIR/course"
STAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP="$COURSE_DIR/.backup_$STAMP"

if [[ "$VERSION" != "student" && "$VERSION" != "teacher" ]]; then
  echo "用法: bash course/apply_version.sh student|teacher"
  exit 1
fi

echo "应用版本: $VERSION"
mkdir -p "$BACKUP"
for d in urdf config launch maps rviz behavior_trees; do
  if [ -d "$PKG_DIR/$d" ]; then
    cp -a "$PKG_DIR/$d" "$BACKUP/" 2>/dev/null || true
  fi
done

cp -a "$COURSE_DIR/$VERSION/urdf/." "$PKG_DIR/urdf/"
cp -a "$COURSE_DIR/$VERSION/config/." "$PKG_DIR/config/"
cp -a "$COURSE_DIR/$VERSION/launch/." "$PKG_DIR/launch/"
cp -a "$COURSE_DIR/$VERSION/maps/." "$PKG_DIR/maps/"
if [ -d "$COURSE_DIR/$VERSION/rviz" ]; then
  mkdir -p "$PKG_DIR/rviz"
  cp -a "$COURSE_DIR/$VERSION/rviz/." "$PKG_DIR/rviz/"
fi
if [ -d "$COURSE_DIR/$VERSION/behavior_trees" ]; then
  mkdir -p "$PKG_DIR/behavior_trees"
  cp -a "$COURSE_DIR/$VERSION/behavior_trees/." "$PKG_DIR/behavior_trees/"
fi

find "$PKG_DIR/urdf" "$PKG_DIR/config" "$PKG_DIR/launch" "$PKG_DIR/maps" "$PKG_DIR/rviz" "$PKG_DIR/behavior_trees" -type f -exec touch {} + 2>/dev/null || true

cd "$WS_DIR"
source /opt/ros/humble/setup.bash
if [ "$VERSION" = "teacher" ]; then
  colcon build --packages-select spark_gazebo spark_nav_planner
else
  colcon build --packages-select spark_gazebo
fi

echo "已应用 $VERSION，备份在: $BACKUP"
echo "请重新启动 Gazebo 和 Nav2。"

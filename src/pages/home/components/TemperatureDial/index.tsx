import React, { useEffect, useState, useRef } from 'react';
import { View, Text } from '@ray-js/ray';
import RayCircleProgress from '@ray-js/circle-progress';
import styles from './index.module.less';
import Strings from '../../../../i18n';

interface TemperatureDialProps {
  tempSet: number;
  tempCurrent: number | string;
  onChange: (temperature: number) => void;
  onSettingClick?: () => void;
  disabled?: boolean;
}

// ==============================
// 1. 温度范围配置
// ==============================

const MIN_TEMP = 10;
const MAX_TEMP = 29;

// ==============================
// 2. 官方圆环配置
// 官方组件内部自动适配屏幕
// ==============================

const RING_RADIUS = 150;
const INNER_RADIUS = 136;

const START_DEGREE = 120;
const OFFSET_DEGREE = 300;

// ==============================
// 3. 自定义刻度配置
// 统一使用 rpx
// ==============================

const DIAL_SIZE = 600;
const DIAL_CENTER = DIAL_SIZE / 2;
const TICK_RADIUS = 252;
const TICK_COUNT = 20;

// ==============================
// 4. 温度转换函数
// ==============================

// 温度转换为百分比
const tempToPercent = (temp: number) => {
  return Math.max(0, Math.min(100, ((temp - MIN_TEMP) / (MAX_TEMP - MIN_TEMP)) * 100));
};

// 百分比转换为温度
const percentToTemp = (percent: number) => {
  const value = Math.max(0, Math.min(100, percent));

  return Math.round(MIN_TEMP + (value / 100) * (MAX_TEMP - MIN_TEMP));
};

// ==============================
// 5. 温度控制组件
// ==============================

export default function TemperatureDial({
  tempSet,
  tempCurrent,
  onChange,
  onSettingClick,
  disabled = false,
}: TemperatureDialProps) {
  const [value, setValue] = useState(tempToPercent(tempSet ?? MIN_TEMP));

  const dragging = useRef(false);

  // 同步设备温度
  useEffect(() => {
    if (disabled) dragging.current = false;
    if (!dragging.current) {
      setValue(tempToPercent(tempSet ?? MIN_TEMP));
    }
  }, [tempSet, disabled]);

  // 触摸开始
  const handleStart = (v: number) => {
    if (disabled) return;
    dragging.current = true;
    setValue(v);
  };

  // 拖动过程中
  const handleMove = (v: number) => {
    if (disabled) return;
    dragging.current = true;
    setValue(v);
  };

  // 松手后下发温度 DP
  const handleEnd = (v: number) => {
    if (disabled) return;
    const temperature = percentToTemp(v);

    dragging.current = false;

    setValue(tempToPercent(temperature));

    console.log('CircleProgress:', v);
    console.log('DP 20 temp_set:', temperature);

    onChange(temperature);
  };

  // ==============================
  // 6. 页面渲染
  // ==============================

  return (
    <View className={styles.container}>
      <View className={styles.ringLayer}>
        <RayCircleProgress
          value={value}
          disable={disabled}
          disableThumbColor="#B0B0B0"
          // 圆环角度
          startDegree={START_DEGREE}
          offsetDegree={OFFSET_DEGREE}
          // 官方圆环尺寸
          ringRadius={RING_RADIUS}
          innerRingRadius={INNER_RADIUS}
          // 白色背景圆环
          colorList={[
            { offset: 0, color: '#FFFFFF' },
            { offset: 1, color: '#FFFFFF' },
          ]}
          // 绿色进度圆环
          trackColorList={[
            { offset: 0, color: '#00E58C' },
            { offset: 1, color: '#00DC78' },
          ]}
          ringBorderColor="rgba(255,255,255,0)"
          // 拖动滑块
          thumbColor="#00DC78"
          thumbRadius={28}
          thumbBorderWidth={3}
          thumbBorderColor="#FFFFFF"
          thumbOffset={32}
          touchCircleStrokeStyle="rgba(0,0,0,0)"
          // 触摸事件
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
        />
      </View>
      <View className={styles.dialFace}>
        {/* 白色环形刻度线 */}
        {Array.from({ length: TICK_COUNT }, (_, index) => {
          const angle = START_DEGREE + (index * OFFSET_DEGREE) / (TICK_COUNT - 1);

          const rad = (angle * Math.PI) / 180;

          const left = DIAL_CENTER + TICK_RADIUS * Math.cos(rad);

          const top = DIAL_CENTER + TICK_RADIUS * Math.sin(rad);

          return (
            <View
              key={index}
              className={styles.tick}
              style={{
                left: `${left}rpx`,
                top: `${top}rpx`,
                transform: `translate(-50%, -50%) rotate(${angle + 90}deg)`,
              }}
            />
          );
        })}

        {/* 中心白色圆盘 */}
        <View className={styles.innerCircle}>
          <Text className={styles.outdoorLabel}>{Strings.getLang('dsc_outdoor')}</Text>

          <Text className={styles.outdoorLabel}>{Strings.getLang('dsc_temperature')}</Text>

          {/* 当前室外温度 */}
          <View className={styles.outdoorValue}>
            <Text className={styles.outdoorNumber}>{tempCurrent ?? '--'}</Text>

            {tempCurrent != null && tempCurrent !== '--' && (
              <Text className={styles.degree}>°C</Text>
            )}
          </View>

          <View
            className={styles.settingHitArea}
            onClick={disabled ? undefined : onSettingClick}
            style={{ opacity: disabled ? 0.5 : 1 }}
          >
            <Text className={styles.settingLabel}>{Strings.getLang('dsc_temp_set')}</Text>
            <Text className={styles.settingValue}>{percentToTemp(value)}°C</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

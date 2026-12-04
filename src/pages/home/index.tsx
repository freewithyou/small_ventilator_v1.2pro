
import React, { useState } from 'react';
import { Text, View } from '@ray-js/ray';
import { NavBar } from '@ray-js/smart-ui';
import { useActions, useProps } from '@ray-js/panel-sdk';
import styles from './index.module.less';
import { Icon } from '@ray-js/icons';

const COUNTDOWN_OPTIONS = [
  'cancel',
  '1h',
  '2h',
  '3h',
  '4h',
  '5h',
  '6h',
  '7h',
  '8h',
  '9h',
  '10h',
  '11h',
  '12h',
];

export function Home() {
  const actions = useActions();

  // 实时读取设备 DP
  const power = useProps(state => state.switch);
  const mode = useProps(state => state.mode);
  const fanSpeed = useProps(state => state.fan_speed);
  const tempSet = useProps(state => state.temp_set);
  const tempCurrent = useProps(state => state.temp_current);
  const rhSwitch = useProps(state => state.RH_switch);
  const rhThreshold = useProps(state => state.RH_threshold);
  const rhValue = useProps(state => state.RH_value);
  const countdownSet = useProps(state => state.countdown_set);
  const countdownLeft = useProps(state => state.countdown_left);
  const powerful = useProps(state => state.powerful);
  const freeCooling = useProps(state => state.free_cooling);
  const light = useProps(state => state.light);
  const filter = useProps(state => state.filter);
  const fault = useProps(state => state.fault);

  const [showTimer, setShowTimer] = useState(false);
  const [showMore, setShowMore] = useState(false);

  const currentTemp = Number(tempSet ?? 20);
  const currentRH = Number(rhThreshold ?? 65);
  const currentSpeed = Number(fanSpeed ?? 0);

  // 温度设置
  const changeTemperature = (step: number) => {
    const next = Math.max(10, Math.min(29, currentTemp + step));
    actions.temp_set.set(next);
  };

  // RH 阈值设置
  const changeRH = (step: number) => {
    const next = Math.max(40, Math.min(95, currentRH + step));
    actions.RH_threshold.set(next);
  };

  // 风速循环
  const changeSpeed = () => {
    const next = (currentSpeed + 1) % 4;
    actions.fan_speed.set(next);
  };

  // 倒计时
  const setCountdown = (value: string) => {
    actions.countdown_set.set(value);
    setShowTimer(false);
  };

  const toggle = (code: 'switch' | 'powerful' | 'RH_switch' | 'free_cooling' | 'light') => {
    actions[code].toggle();
  };

  const formatCountdown = (value: unknown) => {
    if (!value || value === 'cancel') return '关闭';
    return String(value);
  };

  const formatRemaining = (value: unknown) => {
    const minutes = Number(value ?? 0);
    if (!minutes) return '0min';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0
      ? `${hours}h${mins > 0 ? `${mins}min` : ''}`
      : `${mins}min`;
  };

  return (
    <View className={styles.page}>
      <NavBar
        title="SMALL VENTILATOR"
        leftText=" "
        leftTextType="back"
      />

      {/* 温度仪表盘 */}
      <View className={styles.temperatureArea}>
        <View className={styles.dial}>
          <View className={styles.dialInner}>
            <Text className={styles.outdoorLabel}>
              Outdoor Temperature
            </Text>

            <View className={styles.outdoorTemperature}>
              <Text>
                {tempCurrent !== undefined && tempCurrent !== null
                  ? tempCurrent
                  : '--'}
              </Text>
              <Text className={styles.degree}>°C</Text>
            </View>

            <Text className={styles.settingLabel}>
              Temperature Setting
            </Text>

            <View className={styles.settingTemperature}>
              <Text>{currentTemp}°C</Text>
            </View>

            <View className={styles.temperatureButtons}>
              <View
                className={styles.tempButton}
                onClick={() => changeTemperature(-1)}
              >
                <Text>−</Text>
              </View>

              <View
                className={styles.tempButton}
                onClick={() => changeTemperature(1)}
              >
                <Text>+</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* RH 和倒计时数据 */}
      <View className={styles.statusGrid}>
        <View className={styles.statusCell}>
          <Text className={styles.statusLabel}>RH Threshold</Text>
          <View className={styles.valueRow}>
            <Text className={styles.statusValue}>
              {rhThreshold ?? '--'}%
            </Text>
            <View className={styles.smallAdjust}>
              <Text onClick={() => changeRH(-1)}>−</Text>
              <Text onClick={() => changeRH(1)}>+</Text>
            </View>
          </View>
        </View>

        <View className={styles.statusCell}>
          <Text className={styles.statusLabel}>RH Value</Text>
          <Text className={styles.statusValue}>
            {rhValue ?? '--'}%
          </Text>
        </View>

        <View className={styles.statusCell}>
          <Text className={styles.statusLabel}>Countdown</Text>
          <Text className={styles.statusValue}>
            {formatCountdown(countdownSet)}
          </Text>
        </View>

        <View className={styles.statusCell}>
          <Text className={styles.statusLabel}>Remaining Time</Text>
          <Text className={styles.statusValue}>
            {formatRemaining(countdownLeft)}
          </Text>
        </View>
      </View>

      {/* 底部控制按钮 */}
      <View className={styles.controlArea}>
        <View className={styles.controlRow}>
          <ControlItem
            icon="⏻"
            label="ON"
            active={!!power}
            onClick={() => toggle('switch')}
          />

          <ControlItem
            icon="⌂"
            label="Heat Recovery"
            active={mode === 'ventilate'}
            onClick={() => actions.mode.set('ventilate')}
          />

          <ControlItem
            icon="✿"
            label={`Speed ${currentSpeed}`}
            active={true}
            onClick={changeSpeed}
          />

          <ControlItem
            icon="✺"
            label="Powerful"
            active={!!powerful}
            onClick={() => toggle('powerful')}
          />
        </View>

        <View className={styles.controlRow}>
          <ControlItem
            icon="♨"
            label="RH Switch"
            active={!!rhSwitch}
            onClick={() => toggle('RH_switch')}
          />

          <ControlItem
            icon="❄"
            label="Free Cooling"
            active={!!freeCooling}
            onClick={() => toggle('free_cooling')}
          />

          <ControlItem
            icon="◷"
            label="Timer"
            active={false}
            onClick={() => setShowTimer(true)}
          />

          <ControlItem
            icon="▦"
            label="More"
            active={showMore}
            onClick={() => setShowMore(!showMore)}
          />
        </View>
      </View>

      {/* 倒计时选择弹窗 */}
      {showTimer && (
        <View className={styles.mask}>
          <View className={styles.popup}>
            <Text className={styles.popupTitle}>
              Countdown
            </Text>

            {COUNTDOWN_OPTIONS.map(item => (
              <View
                key={item}
                className={styles.option}
                onClick={() => setCountdown(item)}
              >
                <Text className={styles.optionText}>
                  {item === 'cancel' ? 'Cancel Timer' : item}
                </Text>
                <Text>
                  {countdownSet === item ? '✓' : ''}
                </Text>
              </View>
            ))}

            <Text
              className={styles.closeButton}
              onClick={() => setShowTimer(false)}
            >
              Close
            </Text>
          </View>
        </View>
      )}

      {/* 更多功能 */}
      {showMore && (
        <View className={styles.mask}>
          <View className={styles.popup}>
            <Text className={styles.popupTitle}>More Settings</Text>

            <View className={styles.option}>
              <Text>Light</Text>
              <Text
                onClick={() => toggle('light')}
              >
                {light ? 'ON' : 'OFF'}
              </Text>
            </View>

            <View className={styles.option}>
              <Text>Filter Cleaning</Text>
              <Text>{filter ? 'Required' : 'Normal'}</Text>
            </View>

            <View className={styles.option}>
              <Text>Fault</Text>
              <Text>{fault ?? 'Normal'}</Text>
            </View>

            <View className={styles.option}>
              <Text>Mode</Text>
              <Text>{mode ?? '--'}</Text>
            </View>

            <Text
              className={styles.closeButton}
              onClick={() => setShowMore(false)}
            >
              Close
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

interface ControlItemProps {
  icon: string;
  label: string;
  active: boolean;
  onClick: () => void;
}

function ControlItem({
  icon,
  label,
  active,
  onClick,
}: ControlItemProps) {
  return (
    <View className={styles.controlItem} onClick={onClick}>
      <View
        className={`${styles.controlIcon} ${
          active ? styles.active : ''
        }`}
      >
        <Text className={styles.iconText}>{icon}</Text>
      </View>

      <Text className={styles.controlLabel}>{label}</Text>
    </View>
  );
}

export default Home;

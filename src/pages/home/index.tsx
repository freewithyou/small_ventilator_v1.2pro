import React, { useState, useCallback, useEffect } from 'react';
import {
  Text,
  View,
  navigateBack,
  navigateTo,
  showToast,
  getSystemInfoSync,
  device,
} from '@ray-js/ray';

import * as Ray from '@ray-js/ray';

import { ActionSheet, NavBar, Slider } from '@ray-js/smart-ui';

import { useActions, useProps, useDevice } from '@ray-js/panel-sdk';

import { Icon } from '@ray-js/icons';
import iconMore from '@tuya-miniapp/icons/dist/svg/More';

import styles from './index.module.less';
import TemperatureDial from './components/TemperatureDial';
import { getTimerData } from './timerConfig';

// ========================================
// 750rpx 设计基准及主题配置
// ========================================

const DESIGN_WIDTH = 750;

// 工作模式 DP 枚举及英文显示名称
const MODE_OPTIONS = [
  { id: 'supply', name: 'Supply' },
  { id: 'exhaust', name: 'Exhaust' },
  { id: 'ventilate', name: 'Heat Recovery' },
] as const;

type WorkMode = (typeof MODE_OPTIONS)[number]['id'];

// 倒计时 DP 枚举及英文显示名称
const COUNTDOWN_OPTIONS = [
  { id: 'cancel', name: 'Off' },
  { id: '1h', name: '1h' },
  { id: '2h', name: '2h' },
  { id: '3h', name: '3h' },
  { id: '4h', name: '4h' },
  { id: '5h', name: '5h' },
  { id: '6h', name: '6h' },
  { id: '7h', name: '7h' },
  { id: '8h', name: '8h' },
  { id: '9h', name: '9h' },
  { id: '10h', name: '10h' },
  { id: '11h', name: '11h' },
  { id: '12h', name: '12h' },
] as const;

type CountdownValue = (typeof COUNTDOWN_OPTIONS)[number]['id'];

// 导航栏背景颜色
const NAVBAR_BACKGROUND = '#01a743';

// 导航栏图标颜色
const NAVBAR_ICON_COLOR = '#FFFFFF';

// 控制按钮图标颜色
const ACTIVE_ICON_COLOR = '#FFFFFF';
const INACTIVE_ICON_COLOR = '#A3DFC4';

// 将设计稿 rpx 尺寸转换为实际 px
function rpxToPx(value: number): number {
  const systemInfo = getSystemInfoSync();
  const screenWidth = systemInfo.windowWidth || 375;

  return (value * screenWidth) / DESIGN_WIDTH;
}

// ========================================
// 控制按钮图标类型
// ========================================

type ControlIconType =
  | 'icon-a-playfill'
  | 'icon-repeat'
  | 'icon-wind'
  | 'icon-a-boltfill'
  | 'icon-a-dropfill'
  | 'icon-snow'
  | 'icon-timer'
  | 'icon-a-wrenchandscrewdriverfill';

// 控制按钮组件属性
interface ControlItemProps {
  icon: ControlIconType;
  label: string;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  dimmed?: boolean;
}

// ========================================
// 控制按钮组件
// ========================================

function ControlItem({
  icon,
  label,
  active,
  onClick,
  disabled = false,
  dimmed = false,
}: ControlItemProps) {
  return (
    <View
      className={styles.controlItem}
      onClick={disabled ? undefined : onClick}
      style={{ opacity: disabled || dimmed ? 0.5 : 1 }}
    >
      <View className={`${styles.controlIcon} ${active ? styles.active : ''}`}>
        <Icon
          type={icon}
          size={rpxToPx(56)}
          color={active ? ACTIVE_ICON_COLOR : INACTIVE_ICON_COLOR}
        />
      </View>

      <Text className={styles.controlLabel}>{label}</Text>
    </View>
  );
}

// ========================================
// 首页组件
// ========================================

export function Home() {
  const actions = useActions();

  // ========================================
  // 获取当前设备信息
  // ========================================

  // 动态获取设备名称
  const deviceName = useDevice(device => device?.devInfo?.name);

  // 动态获取设备 ID
  const deviceId = useDevice(device => device?.devInfo?.devId);

  // ========================================
  // 实时读取设备 DP
  // ========================================

  // 读取全部 DP，供云定时配置自动匹配默认值
  const dpState = useProps(state => state);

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

  const powerEnabled = power === true;
  const speedEnabled = powerEnabled && powerful === false;
  const tempEnabled = powerEnabled && freeCooling === true;
  const rhEnabled = powerEnabled && rhSwitch === true;

  const light = useProps(state => state.light);

  const filter = useProps(state => state.filter);

  const fault = useProps(state => state.fault);

  // ========================================
  // 弹窗状态
  // ========================================

  const [showMore, setShowMore] = useState(false);
  const [showMode, setShowMode] = useState(false);
  const [showCountdown, setShowCountdown] = useState(false);

  // 选中状态直接跟随设备 DP，避免额外维护一份模式状态
  const modeActions = MODE_OPTIONS.map(item => ({
    ...item,
    checked: item.id === mode,
  }));
  const currentModeLabel = MODE_OPTIONS.find(item => item.id === mode)?.name ?? 'Mode';

  const closeModeSheet = () => setShowMode(false);
  const onSelectMode = (evt: { detail: { id?: WorkMode; name?: string } }) => {
    if (!powerEnabled) return;
    const selected = MODE_OPTIONS.find(item => item.id === evt.detail.id);
    if (!selected) return;
    if (selected.id !== mode) {
      actions.mode.set(selected.id);
    }
    closeModeSheet();
  };

  // 倒计时选中状态跟随设备 DP
  const countdownActions = COUNTDOWN_OPTIONS.map(item => ({
    ...item,
    checked: item.id === countdownSet,
  }));

  const closeCountdownSheet = () => setShowCountdown(false);

  const onSelectCountdown = (evt: { detail: { id?: CountdownValue; name?: string } }) => {
    if (!powerEnabled) return;
    const selected = COUNTDOWN_OPTIONS.find(item => item.id === evt.detail.id);
    if (!selected) return;

    // 每次明确选择均下发，由设备决定是否重新开始倒计时
    actions.countdown_set.set(selected.id);
    closeCountdownSheet();
  };

  // 当前 RH 阈值
  const currentRH = Math.max(40, Math.min(95, Math.round(Number(rhThreshold ?? 65) || 65)));

  const [showRH, setShowRH] = useState(false);
  const [rhReady, setRHReady] = useState(false);
  const [draftRH, setDraftRH] = useState(65);
  const [sliderRH, setSliderRH] = useState(65);

  useEffect(() => {
    if (!rhEnabled) setShowRH(false);
  }, [rhEnabled]);

  const openRHSheet = () => {
    if (!rhEnabled) return;
    setRHReady(false);
    setDraftRH(currentRH);
    setSliderRH(currentRH);
    setShowRH(true);
  };

  const closeRHSheet = () => setShowRH(false);

  const onRHChange = (value: number) => {
    if (!rhEnabled) return;
    if (Number.isFinite(value)) {
      setDraftRH(Math.max(40, Math.min(95, Math.round(value))));
    }
  };

  const onRHAfterChange = (value: number) => {
    if (!rhEnabled) return;
    if (!Number.isFinite(value)) return;
    const next = Math.max(40, Math.min(95, Math.round(value)));
    setSliderRH(next);
    setDraftRH(next);
  };

  const adjustRH = (step: number) => {
    onRHAfterChange(draftRH + step);
  };

  const confirmRH = () => {
    if (!rhEnabled) {
      closeRHSheet();
      return;
    }
    if (draftRH !== currentRH) {
      actions.RH_threshold.set(draftRH);
    }
    closeRHSheet();
  };

  // 当前 设置温度
  const currentTemp = Math.max(10, Math.min(29, Math.round(Number(tempSet ?? 10) || 10)));

  const [showTemp, setShowTemp] = useState(false);
  const [tempReady, setTempReady] = useState(false);
  const [draftTemp, setDraftTemp] = useState(10);
  const [sliderTemp, setSliderTemp] = useState(10);

  useEffect(() => {
    if (!tempEnabled) setShowTemp(false);
  }, [tempEnabled]);

  const openTempSheet = () => {
    if (!tempEnabled) return;
    setTempReady(false);
    setDraftTemp(currentTemp);
    setSliderTemp(currentTemp);
    setShowTemp(true);
  };

  const closeTempSheet = () => setShowTemp(false);

  const onTempChange = (value: number) => {
    if (!tempEnabled) return;
    if (Number.isFinite(value)) {
      setDraftTemp(Math.max(10, Math.min(29, Math.round(value))));
    }
  };

  const onTempAfterChange = (value: number) => {
    if (!tempEnabled) return;
    if (!Number.isFinite(value)) return;
    const next = Math.max(10, Math.min(29, Math.round(value)));
    setSliderTemp(next);
    setDraftTemp(next);
  };

  const adjustTemp = (step: number) => {
    onTempAfterChange(draftTemp + step);
  };

  const confirmTemp = () => {
    if (!tempEnabled) {
      closeTempSheet();
      return;
    }
    if (draftTemp !== currentTemp) {
      actions.temp_set.set(draftTemp);
    }
    closeTempSheet();
  };

  // 当前风速
  const currentSpeed = Math.max(0, Math.min(3, Math.round(Number(fanSpeed ?? 0) || 0)));

  const [showSpeed, setShowSpeed] = useState(false);
  const [speedReady, setSpeedReady] = useState(false);
  const [draftSpeed, setDraftSpeed] = useState(0);
  const [sliderSpeed, setSliderSpeed] = useState(0);

  useEffect(() => {
    if (!powerEnabled) {
      setShowMode(false);
      setShowCountdown(false);
      setShowMore(false);
    }
  }, [powerEnabled]);

  useEffect(() => {
    if (!speedEnabled) setShowSpeed(false);
  }, [speedEnabled]);

  const openSpeedSheet = () => {
    if (!powerEnabled) return;
    if (powerful === true) {
      actions.powerful.set(false);
      return;
    }
    if (!speedEnabled) return;
    setSpeedReady(false);
    setDraftSpeed(currentSpeed);
    setSliderSpeed(currentSpeed);
    setShowSpeed(true);
  };

  const closeSpeedSheet = () => setShowSpeed(false);

  const onSpeedChange = (value: number) => {
    if (!speedEnabled) return;
    if (Number.isFinite(value)) {
      setDraftSpeed(Math.max(0, Math.min(3, Math.round(value))));
    }
  };

  const onSpeedAfterChange = (value: number) => {
    if (!speedEnabled) return;
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(3, Math.round(value)));
    setSliderSpeed(next);
    setDraftSpeed(next);
  };

  const adjustSpeed = (step: number) => {
    onSpeedAfterChange(draftSpeed + step);
  };

  const confirmSpeed = () => {
    if (!speedEnabled) {
      closeSpeedSheet();
      return;
    }
    if (draftSpeed !== currentSpeed) {
      actions.fan_speed.set(draftSpeed);
    }
    closeSpeedSheet();
  };

  // ========================================
  // NavBar 导航栏事件
  // ========================================

  // 左侧返回：退出设备面板
  const onClickLeft = useCallback(() => {
    const runtime = Ray as typeof Ray & {
      exitMiniProgram?: (options: { fail?: () => void }) => void;
    };

    if (typeof runtime.exitMiniProgram === 'function') {
      runtime.exitMiniProgram({
        fail: () => {
          navigateBack({ delta: 1 });
        },
      });

      return;
    }

    // 兼容未提供退出接口的运行环境
    navigateBack({
      delta: 1,
    });
  }, []);

  // 右侧 More：打开涂鸦标准设备详情页
  const onClickRight = useCallback(() => {
    if (!powerEnabled) return;
    if (!deviceId) {
      showToast({
        title: 'Device unavailable',
        icon: 'none',
      });

      return;
    }

    navigateTo({
      url: `functional://settings/detail?deviceId=${encodeURIComponent(deviceId)}`,

      fail: error => {
        console.error('Open device details failed:', error);

        showToast({
          title: 'Unable to open device details',
          icon: 'none',
        });
      },
    });
  }, [deviceId, powerEnabled]);

  // ========================================
  // 设备控制
  // ========================================

  // 云定时：DP 配置统一由 timerConfig.ts 管理
  const openCloudTimer = useCallback(() => {
    if (!powerEnabled) return;
    if (!deviceId) {
      showToast({
        title: 'Device unavailable',
        icon: 'none',
      });
      return;
    }

    setShowMore(false);

    device.openTimerPage({
      deviceId,
      category: 'schedule',
      data: getTimerData(dpState),
      fail: error => {
        console.error('Open timer failed:', error);
        showToast({
          title: 'Unable to open timer',
          icon: 'none',
        });
      },
    });
  }, [deviceId, dpState, powerEnabled]);

  // 开关控制
  const toggle = (code: 'switch' | 'powerful' | 'RH_switch' | 'free_cooling' | 'light') => {
    if (code !== 'switch' && !powerEnabled) return;
    actions[code].toggle();
  };

  // ========================================
  // 数据格式化
  // ========================================

  // 格式化倒计时
  const formatCountdown = (value: unknown) => {
    if (value === 'cancel') {
      return 'Off';
    }
    if (!value) return '--';

    return String(value);
  };

  // 格式化剩余时间
  const formatRemaining = (value: unknown) => {
    const minutes = Number(value ?? 0);

    if (!minutes) {
      return '0min';
    }

    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    return hours > 0 ? `${hours}h${mins > 0 ? `${mins}min` : ''}` : `${mins}min`;
  };

  // ========================================
  // 页面渲染
  // ========================================

  return (
    <View className={styles.page}>
      {/* ======================================== */}
      {/* Smart UI 官方导航栏 */}
      {/* ======================================== */}

      <View className={styles.navBarArea}>
        <NavBar
          title={deviceName || ''}
          leftArrow
          rightIcon={iconMore}
          rightIconColor={NAVBAR_ICON_COLOR}
          rightIconSize={rpxToPx(48)}
          background={NAVBAR_BACKGROUND}
          border={false}
          round={false}
          fixed={false}
          placeholder={false}
          safeAreaInsetTop
          titleClass={styles.navBarTitle}
          zIndex={10}
          onClickLeft={onClickLeft}
          onClickRight={onClickRight}
        />
      </View>

      {/* ======================================== */}
      {/* 温度仪表盘 */}
      {/* ======================================== */}

      <View className={styles.temperatureArea}>
        <TemperatureDial
          tempSet={currentTemp}
          disabled={!tempEnabled}
          onSettingClick={openTempSheet}
          tempCurrent={mode === 'exhaust' ? '--' : tempCurrent ?? '--'}
          onChange={temperature => {
            if (tempEnabled) actions.temp_set.set(temperature);
          }}
        />
      </View>

      {/* ======================================== */}
      {/* RH 和倒计时数据 */}
      {/* ======================================== */}

      <View className={styles.statusGrid}>
        {/* RH 阈值：点击整个区域打开动作面板 */}
        <View className={styles.statusCell} onClick={rhEnabled ? openRHSheet : undefined}>
          <Text className={styles.statusLabel} style={{ opacity: rhEnabled ? 1 : 0.5 }}>
            RH Threshold
          </Text>
          <Text className={styles.statusValue} style={{ opacity: rhEnabled ? 1 : 0.5 }}>
            {rhThreshold == null ? '--' : `${rhThreshold}%`}
          </Text>
        </View>

        {/* 当前 RH */}

        <View className={styles.statusCell}>
          <Text className={styles.statusLabel}>RH Value</Text>

          <Text className={styles.statusValue}>{rhValue ?? '--'}%</Text>
        </View>

        {/* 倒计时设置：点击整个区域打开动作面板 */}

        <View
          className={styles.statusCell}
          onClick={powerEnabled ? () => setShowCountdown(true) : undefined}
          style={{ opacity: powerEnabled ? 1 : 0.5 }}
        >
          <Text className={styles.statusLabel}>Countdown</Text>

          <Text className={styles.statusValue}>{formatCountdown(countdownSet)}</Text>
        </View>

        {/* 剩余时间 */}

        <View className={styles.statusCell}>
          <Text className={styles.statusLabel}>Remaining Time</Text>

          <Text className={styles.statusValue}>{formatRemaining(countdownLeft)}</Text>
        </View>
      </View>

      {/* ======================================== */}
      {/* 底部控制按钮 */}
      {/* ======================================== */}

      <View className={styles.controlArea}>
        {/* 第一排控制按钮 */}

        <View className={styles.controlRow}>
          {/* 电源开关 */}

          <ControlItem
            icon="icon-a-playfill"
            label={powerEnabled ? 'ON' : 'OFF'}
            active={!!power}
            onClick={() => toggle('switch')}
          />

          {/* 工作模式设置 */}

          <ControlItem
            icon="icon-repeat"
            disabled={!powerEnabled}
            label={currentModeLabel}
            active={MODE_OPTIONS.some(item => item.id === mode) || showMode}
            onClick={() => setShowMode(true)}
          />

          {/* 风速设置 */}

          <ControlItem
            icon="icon-wind"
            disabled={!powerEnabled}
            label={`Speed ${currentSpeed}`}
            active={speedEnabled}
            dimmed={powerEnabled && !speedEnabled}
            onClick={openSpeedSheet}
          />

          {/* 强劲模式 */}

          <ControlItem
            icon="icon-a-boltfill"
            disabled={!powerEnabled}
            label="Powerful"
            active={!!powerful}
            onClick={() => toggle('powerful')}
          />
        </View>

        {/* 第二排控制按钮 */}

        <View className={styles.controlRow}>
          {/* 湿度开关 */}

          <ControlItem
            icon="icon-a-dropfill"
            disabled={!powerEnabled}
            label="RH Switch"
            active={!!rhSwitch}
            onClick={() => toggle('RH_switch')}
          />

          {/* 自由冷却 */}

          <ControlItem
            icon="icon-snow"
            disabled={!powerEnabled}
            label="Free Cooling"
            active={!!freeCooling}
            onClick={() => toggle('free_cooling')}
          />

          {/* 云定时 */}

          <ControlItem
            icon="icon-timer"
            disabled={!powerEnabled}
            label="Timer"
            active={false}
            onClick={openCloudTimer}
          />

          {/* 新风机更多功能设置 */}

          <ControlItem
            icon="icon-a-wrenchandscrewdriverfill"
            disabled={!powerEnabled}
            label="More"
            active={showMore}
            onClick={() => {
              setShowMore(!showMore);
            }}
          />
        </View>
      </View>

      {/* ======================================== */}
      {/* 新风机更多功能弹窗 */}
      {/* ======================================== */}

      {/* 工作模式动作面板 */}
      <ActionSheet
        show={showMode && powerEnabled}
        title="Working Mode"
        cancelText="Cancel"
        actions={modeActions}
        round
        safeAreaInsetBottom={false}
        closeOnClickAction={false}
        closeOnClickOverlay
        onSelect={onSelectMode}
        onClose={closeModeSheet}
        onCancel={closeModeSheet}
      />

      {/* 倒计时动作面板：沿用全局 ActionSheet 样式 */}
      <ActionSheet
        show={showCountdown && powerEnabled}
        title="Countdown"
        cancelText="Cancel"
        actions={countdownActions}
        round
        safeAreaInsetBottom={false}
        closeOnClickAction={false}
        closeOnClickOverlay
        onSelect={onSelectCountdown}
        onClose={closeCountdownSheet}
        onCancel={closeCountdownSheet}
      />

      {/* 风速动作面板：动画完成后再挂载 Slider */}
      <View>
        <ActionSheet
          show={showSpeed && speedEnabled}
          title="Fan Speed"
          cancelText="Cancel"
          confirmText="Confirm"
          round
          safeAreaInsetBottom={false}
          closeOnClickOverlay
          onClose={closeSpeedSheet}
          onCancel={closeSpeedSheet}
          onConfirm={confirmSpeed}
          onAfterEnter={() => setSpeedReady(true)}
          onAfterLeave={() => setSpeedReady(false)}
        >
          <View className={styles['content-number']}>
            <View className={styles['demo-header']}>
              <Text className={styles['demo-text']}>{draftSpeed}</Text>
            </View>
            <View className={styles['demo-slider']}>
              <View className={styles.speedAdjust} onClick={() => adjustSpeed(-1)}>
                <View className={styles.speedMinus} />
              </View>
              <View className={styles.speedTrack}>
                {speedReady && (
                  <Slider
                    min={0}
                    max={3}
                    step={1}
                    value={sliderSpeed}
                    disabled={!speedEnabled}
                    onChange={onSpeedChange}
                    onAfterChange={onSpeedAfterChange}
                    minTrackHeight={`${rpxToPx(8)}px`}
                    maxTrackHeight={`${rpxToPx(8)}px`}
                    maxTrackRadius={`${rpxToPx(8)}px`}
                    minTrackRadius={`${rpxToPx(8)}px`}
                    maxTrackWidth={`${rpxToPx(466)}px`}
                    minTrackWidth={`${rpxToPx(56)}px`}
                    deps={[speedReady]}
                    maxTrackColor="#d8d8d8"
                    thumbColor="#ffffff"
                    thumbWidth={`${rpxToPx(56)}px`}
                    thumbHeight={`${rpxToPx(56)}px`}
                    thumbRadius={`${rpxToPx(28)}px`}
                  />
                )}
              </View>
              <View className={styles.speedAdjust} onClick={() => adjustSpeed(1)}>
                <View className={styles.speedPlus} />
              </View>
            </View>
          </View>
        </ActionSheet>
      </View>

      {/* RH 阈值动作面板：动画完成后再挂载 Slider */}
      <View>
        <ActionSheet
          show={showRH && rhEnabled}
          title="RH Threshold"
          cancelText="Cancel"
          confirmText="Confirm"
          round
          safeAreaInsetBottom={false}
          closeOnClickOverlay
          onClose={closeRHSheet}
          onCancel={closeRHSheet}
          onConfirm={confirmRH}
          onAfterEnter={() => setRHReady(true)}
          onAfterLeave={() => setRHReady(false)}
        >
          <View className={styles['content-number']}>
            <View className={styles['demo-header']}>
              <Text className={styles['demo-text']}>{draftRH}%</Text>
            </View>
            <View className={styles['demo-slider']}>
              <View className={styles.speedAdjust} onClick={() => adjustRH(-1)}>
                <View className={styles.speedMinus} />
              </View>
              <View className={styles.speedTrack}>
                {rhReady && (
                  <Slider
                    min={40}
                    max={95}
                    step={1}
                    value={sliderRH}
                    disabled={!rhEnabled}
                    onChange={onRHChange}
                    onAfterChange={onRHAfterChange}
                    minTrackHeight={`${rpxToPx(8)}px`}
                    maxTrackHeight={`${rpxToPx(8)}px`}
                    maxTrackRadius={`${rpxToPx(8)}px`}
                    minTrackRadius={`${rpxToPx(8)}px`}
                    maxTrackWidth={`${rpxToPx(466)}px`}
                    minTrackWidth={`${rpxToPx(56)}px`}
                    deps={[rhReady]}
                    maxTrackColor="#d8d8d8"
                    thumbColor="#ffffff"
                    thumbWidth={`${rpxToPx(56)}px`}
                    thumbHeight={`${rpxToPx(56)}px`}
                    thumbRadius={`${rpxToPx(28)}px`}
                  />
                )}
              </View>
              <View className={styles.speedAdjust} onClick={() => adjustRH(1)}>
                <View className={styles.speedPlus} />
              </View>
            </View>
          </View>
        </ActionSheet>
      </View>

      {/* 温度设置动作面板：动画完成后再挂载 Slider */}
      <View>
        <ActionSheet
          show={showTemp && tempEnabled}
          title="Temperature Setting"
          cancelText="Cancel"
          confirmText="Confirm"
          round
          safeAreaInsetBottom={false}
          closeOnClickOverlay
          onClose={closeTempSheet}
          onCancel={closeTempSheet}
          onConfirm={confirmTemp}
          onAfterEnter={() => setTempReady(true)}
          onAfterLeave={() => setTempReady(false)}
        >
          <View className={styles['content-number']}>
            <View className={styles['demo-header']}>
              <Text className={styles['demo-text']}>{draftTemp}°C</Text>
            </View>
            <View className={styles['demo-slider']}>
              <View className={styles.speedAdjust} onClick={() => adjustTemp(-1)}>
                <View className={styles.speedMinus} />
              </View>
              <View className={styles.speedTrack}>
                {tempReady && (
                  <Slider
                    min={10}
                    max={29}
                    step={1}
                    value={sliderTemp}
                    disabled={!tempEnabled}
                    onChange={onTempChange}
                    onAfterChange={onTempAfterChange}
                    minTrackHeight={`${rpxToPx(8)}px`}
                    maxTrackHeight={`${rpxToPx(8)}px`}
                    maxTrackRadius={`${rpxToPx(8)}px`}
                    minTrackRadius={`${rpxToPx(8)}px`}
                    maxTrackWidth={`${rpxToPx(466)}px`}
                    minTrackWidth={`${rpxToPx(56)}px`}
                    deps={[tempReady]}
                    maxTrackColor="#d8d8d8"
                    thumbColor="#ffffff"
                    thumbWidth={`${rpxToPx(56)}px`}
                    thumbHeight={`${rpxToPx(56)}px`}
                    thumbRadius={`${rpxToPx(28)}px`}
                  />
                )}
              </View>
              <View className={styles.speedAdjust} onClick={() => adjustTemp(1)}>
                <View className={styles.speedPlus} />
              </View>
            </View>
          </View>
        </ActionSheet>
      </View>

      {showMore && powerEnabled && (
        <View className={styles.mask}>
          <View className={styles.popup}>
            <Text className={styles.popupTitle}>More Settings</Text>

            {/* 灯光开关 */}

            <View className={styles.option}>
              <Text>Light</Text>

              <Text onClick={() => toggle('light')}>{light ? 'ON' : 'OFF'}</Text>
            </View>

            {/* 滤网清洁状态 */}

            <View className={styles.option}>
              <Text>Filter Cleaning</Text>

              <Text>{filter ? 'Required' : 'Normal'}</Text>
            </View>

            {/* 故障状态 */}

            <View className={styles.option}>
              <Text>Fault</Text>

              <Text>{fault ?? 'Normal'}</Text>
            </View>

            {/* 当前模式 */}

            <View className={styles.option}>
              <Text>Mode</Text>

              <Text>{mode ?? '--'}</Text>
            </View>

            {/* 关闭弹窗 */}

            <Text className={styles.closeButton} onClick={() => setShowMore(false)}>
              Close
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

export default Home;

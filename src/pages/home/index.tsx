import React, { useState, useCallback, useEffect, useRef } from 'react';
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

import {
  ActionSheet,
  Dialog,
  Icon as CustomIcon,
  NavBar,
  Slider,
  Toast,
  ToastInstance,
} from '@ray-js/smart-ui';

import { useActions, useProps, useDevice } from '@ray-js/panel-sdk';

import iconMore from '@tuya-miniapp/icons/dist/svg/More';

import styles from './index.module.less';
import TemperatureDial from './components/TemperatureDial';
import { getTimerData } from './timerConfig';
import Strings from '../../i18n';

// ========================================
// 750rpx 设计基准及主题配置
// ========================================

const DESIGN_WIDTH = 750;

// DP 24：故障 bitmap，bit0~bit7 对应 E1~E8
const FAULT_LABELS = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8'] as const;

function parseFaultBitmap(value: unknown): number | undefined {
  // 兼容数字及十进制数字字符串；未上报或非法值不视为故障恢复
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  if (typeof value === 'string' && !/^\d+$/.test(value.trim())) return undefined;
  const bitmap = Number(value);
  if (!Number.isInteger(bitmap) || bitmap < 0 || bitmap > 255) return undefined;
  return bitmap;
}

// 工作模式 DP 枚举及英文显示名称
const MODE_OPTIONS = [
  { id: 'supply', langKey: 'dsc_supply' },
  { id: 'exhaust', langKey: 'dsc_exhaust' },
  { id: 'ventilate', langKey: 'dsc_ventilate' },
] as const;

type WorkMode = (typeof MODE_OPTIONS)[number]['id'];

// 倒计时 DP 枚举及英文显示名称
const COUNTDOWN_OPTIONS = [
  { id: 'cancel', hours: 0 },
  { id: '1h', hours: 1 },
  { id: '2h', hours: 2 },
  { id: '3h', hours: 3 },
  { id: '4h', hours: 4 },
  { id: '5h', hours: 5 },
  { id: '6h', hours: 6 },
  { id: '7h', hours: 7 },
  { id: '8h', hours: 8 },
  { id: '9h', hours: 9 },
  { id: '10h', hours: 10 },
  { id: '11h', hours: 11 },
  { id: '12h', hours: 12 },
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

const MODE_ICONS = {
  supply: 'supply1',
  exhaust: 'exhaust1',
  ventilate: 'ventilator1',
} as const;

const FAN_ICONS = ['sleep2', 'fan1', 'fan2', 'fan3'] as const;
const FAN_SPEED_LANG_KEYS = ['dsc_sleep', 'dsc_speed1', 'dsc_speed2', 'dsc_speed3'] as const;

type CustomIconName =
  | 'power'
  | 'supply1'
  | 'exhaust1'
  | 'ventilator1'
  | 'sleep2'
  | 'fan1'
  | 'fan2'
  | 'fan3'
  | 'strong'
  | 'humidity3'
  | 'aircooling'
  | 'timer'
  | 'light'
  | 'clean'
  | 'link';

// 控制按钮组件属性
interface ControlItemProps {
  icon: CustomIconName;
  label: string;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  dimmed?: boolean;

  // 新增属性
  iconSize?: number;
  iconColor?: string;
  activeColor?: string;
  inactiveColor?: string;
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
  iconSize = 58,
  iconColor,
  activeColor = ACTIVE_ICON_COLOR,
  inactiveColor = INACTIVE_ICON_COLOR,
}: ControlItemProps) {
  const color = iconColor ?? (active ? activeColor : inactiveColor);

  return (
    <View
      className={styles.controlItem}
      onClick={disabled ? undefined : onClick}
      style={{ opacity: disabled || dimmed ? 0.5 : 1 }}
    >
      <View className={`${styles.controlIcon} ${active ? styles.active : ''}`}>
        <CustomIcon classPrefix="iconfont" name={icon} size={rpxToPx(iconSize)} color={color} />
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

  // DP 15：灯光（可读写）
  const light = useProps(state => state.light);

  // DP 106：滤网清洗（只读）
  const filter = useProps(state => state.filter);

  // DP 101：当前联动（只读）
  const link = useProps(state => state.link);

  // DP 24：故障告警（只读），监听设备上报，不主动下发
  const fault = useProps(state => state.fault);
  const lastFaultRef = useRef(0);

  useEffect(() => {
    const bitmap = parseFaultBitmap(fault);
    if (bitmap === undefined || bitmap === lastFaultRef.current) return;
    lastFaultRef.current = bitmap;

    // 故障解除后允许同一故障再次触发；不弹出恢复提示
    if (bitmap === 0) return;

    // eslint-disable-next-line no-bitwise
    const codes = FAULT_LABELS.filter((_, index) => (bitmap & (1 << index)) !== 0);
    ToastInstance.fail({
      selector: '#airpro-fault-toast',
      message: `${Strings.getLang('dsc_fault')}: ${codes.join(', ')}`,
      duration: 5000,
      position: 'middle',
      width: rpxToPx(480),
      forbidClick: false,
      mask: false,
      zIndex: 1000,
    });
  }, [fault]);

  // ========================================
  // 弹窗状态
  // ========================================

  const [showMode, setShowMode] = useState(false);
  const [showCountdown, setShowCountdown] = useState(false);

  // DP 107：滤网重置（只下发 true，不主动修改 DP 106）
  const [showFilterReset, setShowFilterReset] = useState(false);

  useEffect(() => {
    if (filter !== true) setShowFilterReset(false);
  }, [filter]);

  const openFilterReset = () => {
    if (filter === true) setShowFilterReset(true);
  };

  const closeFilterReset = () => setShowFilterReset(false);

  const confirmFilterReset = () => {
    if (!showFilterReset || filter !== true) {
      closeFilterReset();
      return;
    }
    closeFilterReset();
    actions.filter_reset.set(true);
  };

  // 选中状态直接跟随设备 DP，避免额外维护一份模式状态
  const modeActions = MODE_OPTIONS.map(item => ({
    id: item.id,
    name: Strings.getLang(item.langKey),
    checked: item.id === mode,
  }));
  const currentModeLabel =
    modeActions.find(item => item.id === mode)?.name ?? Strings.getLang('dsc_mode');
  const currentModeIcon = MODE_OPTIONS.some(item => item.id === mode)
    ? MODE_ICONS[mode as WorkMode]
    : MODE_ICONS.ventilate;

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
    id: item.id,
    name:
      item.hours === 0
        ? Strings.getLang('dsc_countdown_off')
        : `${item.hours}${Strings.getLang('dsc_hour')}`,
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
        title: Strings.getLang('dsc_device_unavailable'),
        icon: 'none',
      });

      return;
    }

    navigateTo({
      url: `functional://settings/detail?deviceId=${encodeURIComponent(deviceId)}`,

      fail: error => {
        console.error('Open device details failed:', error);

        showToast({
          title: Strings.getLang('dsc_details_failed'),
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
        title: Strings.getLang('dsc_device_unavailable'),
        icon: 'none',
      });
      return;
    }

    device.openTimerPage({
      deviceId,
      category: 'schedule',
      data: getTimerData(dpState),
      fail: error => {
        console.error('Open timer failed:', error);
        showToast({
          title: Strings.getLang('dsc_timer_failed'),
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
      return Strings.getLang('dsc_countdown_off');
    }
    if (!value) return '--';

    const option = COUNTDOWN_OPTIONS.find(item => item.id === value);
    return option ? `${option.hours}${Strings.getLang('dsc_hour')}` : String(value);
  };

  // 格式化剩余时间
  const formatRemaining = (value: unknown) => {
    const minutes = Number(value ?? 0);

    if (!minutes) {
      return `0${Strings.getLang('dsc_minute')}`;
    }

    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    const hourUnit = Strings.getLang('dsc_hour');
    const minuteUnit = Strings.getLang('dsc_minute');
    return hours > 0
      ? `${hours}${hourUnit}${mins > 0 ? `${mins}${minuteUnit}` : ''}`
      : `${mins}${minuteUnit}`;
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
        {/* DP 101：当前联动，仅 true 时显示 */}
        {link === true && (
          <View className={`${styles.dialStatusIcon} ${styles.dialLinkIcon}`}>
            <CustomIcon classPrefix="iconfont" name="link" size={rpxToPx(42)} color="#00B251" />
          </View>
        )}

        {/* DP 106：滤网清洗，仅 true 时显示 */}
        {filter === true && (
          <View
            className={`${styles.dialStatusIcon} ${styles.dialFilterIcon}`}
            onClick={openFilterReset}
          >
            <CustomIcon classPrefix="iconfont" name="clean" size={rpxToPx(42)} color="#00B251" />
          </View>
        )}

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
            {Strings.getLang('dsc_rh_threshold')}
          </Text>
          <Text className={styles.statusValue} style={{ opacity: rhEnabled ? 1 : 0.5 }}>
            {rhThreshold == null ? '--' : `${rhThreshold}%`}
          </Text>
        </View>

        {/* 当前 RH */}

        <View className={styles.statusCell}>
          <Text className={styles.statusLabel}>{Strings.getLang('dsc_rh_value')}</Text>

          <Text className={styles.statusValue}>{rhValue ?? '--'}%</Text>
        </View>

        {/* 倒计时设置：点击整个区域打开动作面板 */}

        <View
          className={styles.statusCell}
          onClick={powerEnabled ? () => setShowCountdown(true) : undefined}
          style={{ opacity: powerEnabled ? 1 : 0.5 }}
        >
          <Text className={styles.statusLabel}>{Strings.getLang('dsc_countdown')}</Text>

          <Text className={styles.statusValue}>{formatCountdown(countdownSet)}</Text>
        </View>

        {/* 剩余时间 */}

        <View className={styles.statusCell}>
          <Text className={styles.statusLabel}>{Strings.getLang('dsc_remaining_time')}</Text>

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
            icon="power"
            label={Strings.getLang(powerEnabled ? 'dsc_on' : 'dsc_off')}
            active={!!power}
            onClick={() => toggle('switch')}
          />

          {/* 工作模式设置 */}

          <ControlItem
            icon={currentModeIcon}
            disabled={!powerEnabled}
            label={currentModeLabel}
            active={MODE_OPTIONS.some(item => item.id === mode) || showMode}
            onClick={() => setShowMode(true)}
          />

          {/* 风速设置 */}

          <ControlItem
            icon={FAN_ICONS[currentSpeed] ?? FAN_ICONS[0]}
            disabled={!powerEnabled}
            label={Strings.getLang(FAN_SPEED_LANG_KEYS[currentSpeed] ?? FAN_SPEED_LANG_KEYS[0])}
            active={speedEnabled}
            dimmed={powerEnabled && !speedEnabled}
            onClick={openSpeedSheet}
          />

          {/* 强劲模式 */}

          <ControlItem
            icon="strong"
            disabled={!powerEnabled}
            label={Strings.getLang('dsc_powerful')}
            active={!!powerful}
            onClick={() => toggle('powerful')}
          />
        </View>

        {/* 第二排控制按钮 */}

        <View className={styles.controlRow}>
          {/* 湿度开关 */}

          <ControlItem
            icon="humidity3"
            disabled={!powerEnabled}
            label={Strings.getLang('dsc_rh_switch')}
            active={!!rhSwitch}
            onClick={() => toggle('RH_switch')}
          />

          {/* 自由冷却 */}

          <ControlItem
            icon="aircooling"
            disabled={!powerEnabled}
            label={Strings.getLang('dsc_free_cooling')}
            active={!!freeCooling}
            onClick={() => toggle('free_cooling')}
          />

          {/* 云定时 */}

          <ControlItem
            icon="timer"
            disabled={!powerEnabled}
            label={Strings.getLang('dsc_timer')}
            active
            onClick={openCloudTimer}
          />

          {/* DP 15：灯光开关 */}
          <ControlItem
            icon="light"
            disabled={!powerEnabled}
            label={Strings.getLang('dsc_light')}
            active={light === true}
            onClick={() => toggle('light')}
          />
        </View>
      </View>

      {/* ======================================== */}
      {/* 功能设置动作面板 */}
      {/* ======================================== */}

      {/* DP 24：故障告警专用 Toast，选择器全局唯一 */}
      <Toast id="airpro-fault-toast" />

      {/* DP 107：滤网重置确认弹窗，尺寸以 750rpx 为基准 */}
      <Dialog
        show={showFilterReset && filter === true}
        title={Strings.getLang('dsc_filter_reset')}
        message={Strings.getLang('dsc_filter_reset_confirm')}
        width={`${rpxToPx(622)}px`}
        customStyle={{ borderRadius: `${rpxToPx(30)}px` }}
        messageAlign="center"
        showCancelButton
        showConfirmButton
        cancelButtonText={Strings.getLang('dsc_cancel')}
        confirmButtonText={Strings.getLang('dsc_confirm')}
        cancelButtonColor="#555555"
        confirmButtonColor="#FF5000"
        overlay
        overlayStyle={{ backgroundColor: 'rgba(0, 0, 0, 0.65)' }}
        closeOnClickOverlay={false}
        autoClose={false}
        zIndex={100}
        onCancel={closeFilterReset}
        onClose={closeFilterReset}
        onConfirm={confirmFilterReset}
      />

      {/* 工作模式动作面板 */}
      <ActionSheet
        show={showMode && powerEnabled}
        title={Strings.getLang('dsc_working_mode')}
        cancelText={Strings.getLang('dsc_cancel')}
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
        title={Strings.getLang('dsc_countdown')}
        cancelText={Strings.getLang('dsc_cancel')}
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
          title={Strings.getLang('dsc_fan_speed')}
          cancelText={Strings.getLang('dsc_cancel')}
          confirmText={Strings.getLang('dsc_confirm')}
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
              <Text className={styles['demo-text']}>
                {draftSpeed === 0 ? Strings.getLang('dsc_sleep') : draftSpeed}
              </Text>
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
          title={Strings.getLang('dsc_rh_threshold')}
          cancelText={Strings.getLang('dsc_cancel')}
          confirmText={Strings.getLang('dsc_confirm')}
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
          title={Strings.getLang('dsc_temp_set')}
          cancelText={Strings.getLang('dsc_cancel')}
          confirmText={Strings.getLang('dsc_confirm')}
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
    </View>
  );
}

export default Home;

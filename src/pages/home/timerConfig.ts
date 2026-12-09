import Strings from '../../i18n';

// 云定时 DP 配置
// 只需要在这里定义 DP，定时页面会自动生成
export const TIMER_DP_CONFIG = [
  {
    dpId: '1',
    dpCode: 'switch',
    dpName: 'dsc_power',
    rangeKeys: [true, false],
    rangeValues: ['dsc_on', 'dsc_off'],
  },
  {
    dpId: '2',
    dpCode: 'mode',
    dpName: 'dsc_mode',
    rangeKeys: ['supply', 'exhaust', 'ventilate'],
    rangeValues: ['dsc_supply', 'dsc_exhaust', 'dsc_ventilate'],
  },
  {
    dpId: '3',
    dpCode: 'fan_speed',
    dpName: 'dsc_fan_speed',
    rangeKeys: [0, 1, 2, 3],
    rangeValues: ['dsc_sleep', 'dsc_speed1', 'dsc_speed2', 'dsc_speed3'],
  },
] as const;

// 自动生成定时页面 DP 参数
export const getTimerData = (dpState: Record<string, unknown>) => {
  return TIMER_DP_CONFIG.map(config => {
    const index = config.rangeKeys.findIndex(value => value === dpState[config.dpCode]);

    return {
      dpId: config.dpId,

      // 获取当前语言的 DP 名称
      dpName: Strings.getLang(config.dpName),

      // 保留原始 DP 数值
      rangeKeys: [...config.rangeKeys],

      // 获取当前语言的选项名称
      rangeValues: config.rangeValues.map(key => Strings.getLang(key)),

      // 默认选中设备当前状态
      selected: index >= 0 ? index : 0,
    };
  });
};

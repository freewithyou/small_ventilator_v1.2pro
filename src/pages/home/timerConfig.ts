export const TIMER_DP_CONFIG = [
  // 列出要定时的 DP 点  (只需要在这里定义就可以了，定时页面会自动生成)
  {
    dpId: '1',
    dpCode: 'switch',
    dpName: 'Power',
    rangeKeys: [true, false],
    rangeValues: ['ON', 'OFF'],
  },
  {
    dpId: '2',
    dpCode: 'mode',
    dpName: 'Mode',
    rangeKeys: ['supply', 'exhaust', 'ventilate'],
    rangeValues: ['Supply', 'Exhaust', 'Heat Recovery'],
  },
  {
    dpId: '3',
    dpCode: 'fan_speed',
    dpName: 'Fan Speed',
    rangeKeys: [0, 1, 2, 3],
    rangeValues: ['Speed 0', 'Speed 1', 'Speed 2', 'Speed 3'],
  },
];

// 自动生成定时页面 DP 参数
export const getTimerData = (dpState: Record<string, unknown>) => {
  return TIMER_DP_CONFIG.map(config => {
    const index = config.rangeKeys.findIndex(value => value === dpState[config.dpCode]);

    return {
      dpId: config.dpId,
      dpName: config.dpName,
      rangeKeys: config.rangeKeys,
      rangeValues: config.rangeValues,
      selected: index >= 0 ? index : 0,
    };
  });
};

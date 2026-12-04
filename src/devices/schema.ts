export const defaultSchema = [
  {
    attr: 0,
    canTrigger: true,
    code: "switch",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 1,
    mode: "rw",
    name: "开关",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "mode",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 2,
    mode: "rw",
    name: "工作模式",
    property: {
      range: [
        "supply",
        "exhaust",
        "ventilate"
      ],
      type: "enum"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "fan_speed",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 3,
    mode: "rw",
    name: "风速",
    property: {
      unit: "",
      min: 0,
      max: 3,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 16,
    canTrigger: true,
    code: "light",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 15,
    mode: "rw",
    name: "灯光",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "temp_set",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 20,
    mode: "rw",
    name: "温度设置",
    property: {
      unit: "℃",
      min: 10,
      max: 29,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "temp_current",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 21,
    mode: "ro",
    name: "室外温度",
    property: {
      unit: "℃",
      min: -20,
      max: 50,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "countdown_set",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 22,
    mode: "rw",
    name: "倒计时",
    property: {
      range: [
        "cancel",
        "1h",
        "2h",
        "3h",
        "4h",
        "5h",
        "6h",
        "7h",
        "8h",
        "9h",
        "10h",
        "11h",
        "12h"
      ],
      type: "enum"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "countdown_left",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 23,
    mode: "ro",
    name: "倒计时剩余时间",
    property: {
      unit: "min",
      min: 0,
      max: 720,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "fault",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 24,
    mode: "ro",
    name: "故障告警",
    property: {
      label: [
        "E1",
        "E2",
        "E3",
        "E4",
        "E5",
        "E6",
        "E7",
        "E8"
      ],
      type: "bitmap",
      maxlen: 8
    },
    scope: "fault",
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "link",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 101,
    mode: "ro",
    name: "当前联动",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "powerful",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 102,
    mode: "rw",
    name: "超强模式",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "RH_switch",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 103,
    mode: "rw",
    name: "RH功能",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "RH_threshold",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 104,
    mode: "rw",
    name: "RH阈值",
    property: {
      unit: "%",
      min: 40,
      max: 95,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "RH_value",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 105,
    mode: "ro",
    name: "RH数值",
    property: {
      unit: "%",
      min: 1,
      max: 100,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "filter",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 106,
    mode: "ro",
    name: "滤网清洗",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "filter_reset",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 107,
    mode: "wr",
    name: "滤网重置",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "free_cooling",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    id: 108,
    mode: "rw",
    name: "Free Cooling",
    property: {
      type: "bool"
    },
    type: "obj"
  }
] as const;
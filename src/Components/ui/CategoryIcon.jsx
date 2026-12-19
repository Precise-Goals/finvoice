import React from "react";
import {
  FiCoffee,
  FiActivity,
  FiBookOpen,
  FiNavigation,
  FiShoppingBag,
  FiZap,
  FiGrid,
} from "react-icons/fi";

const CATEGORY_MAP = {
  food: { icon: FiCoffee, color: "#1d1d1f", bg: "#f2f2f7" },
  medical: { icon: FiActivity, color: "#d70015", bg: "rgba(215, 0, 21, 0.08)" },
  education: { icon: FiBookOpen, color: "#0071e3", bg: "rgba(0, 113, 227, 0.08)" },
  travel: { icon: FiNavigation, color: "#0f766e", bg: "rgba(15, 118, 110, 0.08)" },
  shopping: { icon: FiShoppingBag, color: "#48484a", bg: "#ebebed" },
  utilities: { icon: FiZap, color: "#b45309", bg: "rgba(217, 119, 6, 0.09)" },

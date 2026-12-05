/**
 * Regime Classify rules: './samples/market_regime_rules_sample.json'
 * 
 */
class RegimeClassifyEngine {

    constructor(ruleDefinitions, allocationMatrixDefinitions, overrideRuleDefinitions) {
        this.regimeRules = ruleDefinitions.sort((a, b) => a.priority - b.priority);
        this.regimeCodeMap = new Map(this.regimeRules.map(rule => [rule.regime_code, rule]));
        this.allocationMatrix = allocationMatrixDefinitions;
        this.allocationMatrixMap = new Map(this.allocationMatrix.map(rule => [rule.regime_code, rule]));
        this.overrideRules = overrideRuleDefinitions.sort((a,b) => a.priority - b.priority);
        this.overrideRuleMap =  new Map(this.overrideRules.map(rule => [rule.override_id, rule]));
        this.overrideActionMap = new Map();
    }

    registerOverrideAction(code, fn) {
        if (typeof code !== "string" || typeof fn !== "function") {
            throw new TypeError("register expects a string code and a function reference.");
        }
        this.overrideActionMap.set(code, fn);
    }

    applyOverrideRule(result, context) {
      result.override_applied = null;

      for (const override of this.overrideRules) {
        if (!this.evaluateNode(override.condition, context)) continue;
        result.override_applied = { ...override };

        for (const action of override.actions || []) {
          const actionFn = this.overrideActionMap.get(action.method);
          if (!actionFn) {
            throw new Error(`No handler registered for override action '${action.method}'.`);
          }

          const args = Array.isArray(action.args) ? action.args : [];
          // Pass this instance as the action's self argument.
          const updatedResult = actionFn(result, context, this, ...args);
          if (updatedResult !== undefined) {
            result = updatedResult;
          }
        }

        // Rules are sorted by priority, so stop after the first matching rule.
        break;
      }

      return result;
    }

    /**
     * Resolves a single operand node (can be a field reference, a static value, or a nested operation).
     * @param {Object} operandNode 
     * @param {Object} context 
     * @returns {any}
     */
    resolveOperand(operandNode, context) {
        if ('field' in operandNode) {
            return context[operandNode.field];
        }
        if ('value' in operandNode) {
            return operandNode.value;
        }
        if ('operator' in operandNode) {
            // It's a nested mathematical or logical expression node
            return this.evaluateNode(operandNode, context);
        }
        return undefined;
    }

    /**
     * Recursively evaluates any AST node (logical operators, comparison operators, or arithmetic operations).
     * @param {Object} node 
     * @param {Object} context 
     * @returns {any}
     */
    evaluateNode(node, context) {
        if (!node || !node.operator) return false;

        const op = node.operator.toUpperCase();
        const operands = node.operands || [];

        // Handle logical operators
        if (op === "AND") {
            return operands.every(subNode => this.evaluateNode(subNode, context));
        }
        if (op === "OR") {
            return operands.some(subNode => this.evaluateNode(subNode, context));
        }
        if (op === "NOT") {
            return !this.evaluateNode(operands[0], context);
        }

        // Handle arithmetic operators (when evaluation is used inside an expression)
        if (op === "+") {
            return this.resolveOperand(operands[0], context) + this.resolveOperand(operands[1], context);
        }
        if (op === "-") {
            return this.resolveOperand(operands[0], context) - this.resolveOperand(operands[1], context);
        }
        if (op === "*") {
            return this.resolveOperand(operands[0], context) * this.resolveOperand(operands[1], context);
        }
        if (op === "/") {
            const denominator = this.resolveOperand(operands[1], context);
            return denominator === 0 ? 0 : this.resolveOperand(operands[0], context) / denominator;
        }

        // Handle comparison and special operators (Leaf comparisons)
        const leftVal = this.resolveOperand(operands[0], context);
        const rightVal = operands[1] ? this.resolveOperand(operands[1], context) : undefined;

        switch (op) {
            case ">":
                return leftVal > rightVal;
            case ">=":
                return leftVal >= rightVal;
            case "<":
                return leftVal < rightVal;
            case "<=":
                return leftVal <= rightVal;
            case "==":
                return leftVal === rightVal;
            case "!=":
                return leftVal !== rightVal;
            case "ABS_APPROX": {
                // operands[0] = field, operands[1] = target, operands[2] = tolerance
                const target = this.resolveOperand(operands[1], context);
                const tolerance = this.resolveOperand(operands[2], context);
                return Math.abs(leftVal - target) <= tolerance;
            }
            default:
                return false;
        }
    }

    /**
     * Determines base regime by executing the ordered priority rule list.
     * @param {Object} context 
     * @returns {string}
     */
    determineBaseRegime(context) {
        for (const rule of this.regimeRules) {
            if (this.evaluateNode(rule.condition, context)) {
                return {
                  "market_classification": {
                    "regime_code": rule.regime_code,
                    "state": rule.state,
                    "description": rule.description,
                    "conditions": rule.condition,
                  },
                  "allocation": this.allocationMatrixMap.get(rule.regime_code).allocation
                };
            }
        }

        let rule = undefined;
        if (context.ad_slope_5 > 0) {
          rule = JSON.parse(JSON.stringify(this.regimeCodeMap.get("REGIME_1")));
          rule.condition = {
            "operator": ">",
            "operands": [
              { "field": "ad_slope_5" },
              { "value": 0 }
            ]
          }
        } else if (context.ad_slope_5 == 0) {
          rule = JSON.parse(JSON.stringify(this.regimeCodeMap.get("REGIME_3")));
          rule.condition = {
            "operator": "==",
            "operands": [
              { "field": "ad_slope_5" },
              { "value": 0 }
            ]
          }
        } else if (context.ad_slope_5 < 0) {
          rule = JSON.parse(JSON.stringify(this.regimeCodeMap.get("REGIME_4")));
          rule.condition = {
            "operator": "<",
            "operands": [
              { "field": "ad_slope_5" },
              { "value": 0 }
            ]
          }
        }
        return {
          "market_classification": {
            "regime_code": rule.regime_code,
            "state": rule.state,
            "description": `No rule matched - ${rule.description}`,
            "conditions": rule.condition,
          },
          "allocation": this.allocationMatrixMap.get(rule.regime_code).allocation
        }
    }

   
}

/* TESTING */

// Define the stock phase rules
const stockPhaseRules = [
  {
    "code": "PHASE_1",
    "priority": 1,
    "state": "Accumulation",
    "description": "Price consolidates sideways within a tight range following a downtrend, while rising A/D Line slope or bullish divergence signals institutional buying",
    "condition": {
      "operator": "AND",
      "operands": [
        {
          "operator": "<",
          "operands": [
            { "field": "range_20" },
            { "value": 0.12 }
          ]
        },
        {
          "operator": ">=",
          "operands": [
            { "field": "sma_20_slope_k5_pct" },
            { "value": -0.015 }
          ]
        },
        {
          "operator": "<=",
          "operands": [
            { "field": "sma_20_slope_k5_pct" },
            { "value": 0.015 }
          ]
        },
        {
          "operator": ">",
          "operands": [
            { "field": "sma_14_ad_slope_k5" },
            { "value": 0 }
          ]
        },
        {
          "operator": "<",
          "operands": [
            { "field": "rvol_contract" },
            { "value": 0.85 }
          ]
        }
      ]
    }
  },
  {
    "code": "PHASE_2",
    "priority": 2,
    "state": "Markup",
    "description": "Confirmed uptrend following a high-volume resistance breakout, with aligned upward A/D momentum",
    "condition": {
      "operator": "AND",
      "operands": [
        {
          "operator": ">=",
          "operands": [
            { "field": "close" },
            { "field": "sma_20" }
          ]
        },
        {
          "operator": ">=",
          "operands": [
            { "field": "sma_20" },
            { "field": "sma_50" }
          ]
        },
        {
          "operator": ">",
          "operands": [
            { "field": "sma_20_slope_k5_pct" },
            { "value": 0.015 }
          ]
        },
        {
          "operator": ">",
          "operands": [
            { "field": "sma_14_ad_slope_k5" },
            { "value": 0 }
          ]
        },
        {
          "operator": "==",
          "operands": [
            { "field": "is_new_high_20" },
            { "value": 1 }
          ]
        },
        {
          "operator": ">",
          "operands": [
            { "field": "rvol" },
            { "value": 1.5 }
          ]
        }
      ]
    }
  },
  {
    "code": "PHASE_3",
    "priority": 3,
    "state": "Distribution",
    "description": "Wide price range and a flat SMA 20 slope with declining A/D and frequent high-volume selling pressure",
    "condition": {
      "operator": "AND",
      "operands": [
        {
          "operator": ">=",
          "operands": [
            { "field": "range_20" },
            { "value": 0.12 }
          ]
        },
        {
          "operator": ">=",
          "operands": [
            { "field": "sma_20_slope_k5_pct" },
            { "value": -0.015 }
          ]
        },
        {
          "operator": "<=",
          "operands": [
            { "field": "sma_20_slope_k5_pct" },
            { "value": 0.015 }
          ]
        },
        {
          "operator": "<",
          "operands": [
            { "field": "sma_14_ad_slope_k5" },
            { "value": 0 }
          ]
        },
        {
          "operator": ">=",
          "operands": [
            { "field": "mfm_rvol_condition_ratio_20" },
            { "value": 0.2 }
          ]
        }
      ]
    }
  },
  {
    "code": "PHASE_4",
    "priority": 4,
    "state": "Markdown",
    "description": "Price below the SMA 20 and SMA 50 with declining SMA 20 and A/D momentum, confirmed by high-volume down sessions",
    "condition": {
      "operator": "AND",
      "operands": [
        {
          "operator": "<",
          "operands": [
            { "field": "close" },
            { "field": "sma_20" }
          ]
        },
        {
          "operator": "<",
          "operands": [
            { "field": "sma_20" },
            { "field": "sma_50" }
          ]
        },
        {
          "operator": "<",
          "operands": [
            { "field": "sma_20_slope_k5_pct" },
            { "value": -0.015 }
          ]
        },
        {
          "operator": "<",
          "operands": [
            { "field": "ad_slope_20" },
            { "value": 0 }
          ]
        },
        {
          "operator": "==",
          "operands": [
            { "field": "is_high_rvol_down_session" },
            { "value": 1 }
          ]
        }
      ]
    }
  }
];


// Override action implementations
function forceRegime(result, context, src, regimeCode) {
  const newRegimeRule = src.regimeCodeMap.get(regimeCode);
  result.market_classification = {
    "regime_code": newRegimeRule.regime_code,
    "state": newRegimeRule.state,
    "description": `Override rule - ${newRegimeRule.description}`,
    "conditions": newRegimeRule.condition,
  };
  result.allocation = src.allocationMatrixMap.get(regimeCode).allocation;
}

function capStockAllocation(result, context, src, maxPercent) {
  result.allocation.w_stock = Math.min(result.allocation.w_stock, maxPercent);
  result.allocation.w_cash = 100 - result.allocation.w_stock;
}

// Create an instance of the RegimeClassifyEngine with the defined rules and allocation matrix
const engine = new RegimeClassifyEngine(marketRegimeRules, allocationMatrix, riskOverrideRules);
engine.registerOverrideAction("force_regime", forceRegime);
engine.registerOverrideAction("cap_w_stock_max", capStockAllocation);

function classifyWithOverrides(context) {
  const result = engine.determineBaseRegime(context);
  return engine.applyOverrideRule(result, context);
}

// Regime 5
console.log(classifyWithOverrides({
    "ratio_ad": 0.1,
    "ceiling": 0,
    "floor": 31
}));
// Regime 1
console.log(classifyWithOverrides({
    "ad_slope_5": 1,
    "ratio_ad": 1.5,
    "index_return_differential_vn30_vnindex": 0.01
}));
// Regime 1 - default
console.log(classifyWithOverrides({
    "ad_slope_5": 10
}));
// Regime 2
console.log(classifyWithOverrides({
    "ad_slope_5": -1,
    "ratio_ad": 0.5,
    "index_return_differential_vn30_vnindex": 0.6
}));
// Regime 3
console.log(classifyWithOverrides({
    "ad_slope_5": 0.01,
    "ratio_ad": 1
}));
// Regime 4
console.log(classifyWithOverrides({
    "ad_slope_5": -1,
    "ratio_ad": 0.2
}));
// Regime 4 - default
console.log(classifyWithOverrides({
    "ad_slope_5": -1
}));

// Override EDGE_CASE_1: force the classification to REGIME_2.
console.log("EDGE_CASE_1 - force_regime:");
console.log(classifyWithOverrides({
  "ad_slope_5": -1,
  "ratio_ad": 0.4,
  "return": 2.0
}));

// Override EDGE_CASE_2: cap stock allocation at 50% when value is below 60% of MA20.
console.log("EDGE_CASE_2 - cap_w_stock_max:");
console.log(classifyWithOverrides({
  "ad_slope_5": 1,
  "ratio_ad": 1.5,
  "index_return_differential_vn30_vnindex": 0.05,
  "ma20_value": 100,
  "all_value": 50
}));
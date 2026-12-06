// Define the stock phase rules
const stockPhaseRules = [
  {
    "code": "SPIKE_UP",
    "priority": 1,
    "state": "Spike Up",
    "description": "Extreme positive return with unusually high relative volume",
    "condition": {
      "operator": "AND",
      "operands": [
        { "operator": ">", "operands": [{ "field": "z_score" }, { "value": 2.5 }] },
        { "operator": ">", "operands": [{ "field": "rvol" }, { "value": 2.5 }] }
      ]
    }
  },
  {
    "code": "CRASH_DOWN",
    "priority": 2,
    "state": "Crash Down",
    "description": "Extreme negative return with unusually high relative volume",
    "condition": {
      "operator": "AND",
      "operands": [
        { "operator": "<", "operands": [{ "field": "z_score" }, { "value": -2.5 }] },
        { "operator": ">", "operands": [{ "field": "rvol" }, { "value": 2.5 }] }
      ]
    }
  },
  {
    "code": "PHASE_1",
    "priority": 3,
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
    "priority": 4,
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
    "priority": 5,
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
    "priority": 6,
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

const MIN_PARTIAL_MATCH_PERCENT = 60;

class PhaseClassifyEngine {

    constructor(ruleDefinitions) {
        this.phaseRules = ruleDefinitions.sort((a, b) => a.priority - b.priority);
        this.phaseCodeMap = new Map(this.phaseRules.map(rule => [rule.regime_code, rule]));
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

    scoreCondition(node, context) {
        if (!node || !node.operator) {
            return { matched: 0, total: 0 };
        }

        const op = node.operator.toUpperCase();
        if (op === "AND" || op === "OR") {
            return (node.operands || []).reduce((score, operand) => {
                const childScore = this.scoreCondition(operand, context);
                return {
                    matched: score.matched + childScore.matched,
                    total: score.total + childScore.total
                };
            }, { matched: 0, total: 0 });
        }

        return {
            matched: this.evaluateNode(node, context) ? 1 : 0,
            total: 1
        };
    }

    /**
     * Determines stock phase by exact match first, then best eligible partial match.
     * @param {Object} context 
     * @returns {string}
     */
    determineStockPhase(context) {
        const scoredRules = this.phaseRules
            .map((rule) => ({
                rule,
                ...this.scoreCondition(rule.condition, context)
            }))
            .filter((candidate) => candidate.total > 0)
            .map((candidate) => ({
                ...candidate,
                matchPercent: candidate.matched / candidate.total * 100
            }));

        const exactMatch = scoredRules.find((candidate) => candidate.matched === candidate.total);
        if (exactMatch) {
            return {
                "code": exactMatch.rule.code,
                "state": exactMatch.rule.state,
                "description": `Exact match (100%) - ${exactMatch.rule.description}`,
                "conditions": exactMatch.rule.condition,
            };
        }

        const bestPartialMatch = scoredRules.reduce((best, candidate) => {
            return !best || candidate.matchPercent > best.matchPercent ? candidate : best;
        }, null);

        if (bestPartialMatch && bestPartialMatch.matchPercent > MIN_PARTIAL_MATCH_PERCENT) {
            const matchPercent = Math.round(bestPartialMatch.matchPercent * 10) / 10;
            return {
                "code": `PARTIAL_${bestPartialMatch.rule.code}`,
                "state": bestPartialMatch.rule.state,
                "description": `Partial match (${matchPercent}%) - ${bestPartialMatch.rule.description}`,
                "conditions": bestPartialMatch.rule.condition,
            };
        }

        return {
          "code": "UNCLASSIFIED",
          "state": "Unclassified",
          "description": bestPartialMatch
              ? `No full match; best candidate ${bestPartialMatch.rule.code} reached ${Math.round(bestPartialMatch.matchPercent * 10) / 10}% (required > ${MIN_PARTIAL_MATCH_PERCENT}%).`
              : "No rule matched",
          "conditions": ""
        };
    }  
}

input = $input.first()?.json

const engine = new PhaseClassifyEngine(
  input.stock_phase_rules
);

classifiedResults = []

for (const context of input.data) {
    result = engine.determineStockPhase(context);
    result.symbol = context.symbol;
    result.time = context.trade_date;
    classifiedResults.push(result);
}

return classifiedResults.map(res => {
    return {
        json: {
            ...res
        }
    };
});
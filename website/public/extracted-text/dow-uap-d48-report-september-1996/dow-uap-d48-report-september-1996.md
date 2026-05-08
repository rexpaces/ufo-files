# Modeling Unlikely Space-Booster Failures in Risk Calculations

This RTI report provides comprehensive analysis of Mode-5 failure responses (failures causing vehicle deviation far from flight line) in the DAMP launch-area risk-computation program, deriving shaping constants and failure probabilities for Atlas, Delta, and Titan launch vehicles through September 1996.

## Key Findings

- ⚠️ **Mode-5 response definition**: Vehicle failures causing debris to impact uprange or many miles away from flight line, regardless of exact failure mechanism; modeled with theoretical impact-density function containing two shaping constants (A and B).

- Overall failure probabilities estimated empirically: Atlas 0.022 (flight phase 0-1), Delta 0.010, Titan 0.040 (based on filtered launch data through August 1996).

- **Shaping constant A** has far greater sensitivity to risk calculations than B; Mode-5 launch-area risks dominated by constant A selection and vehicle breakup assumptions (qa: dynamic pressure × angle of attack).

- Mode-5 failures account for ~12.5% of total failure probability during first 120 seconds of Atlas flight, but represent ~90% of total casualty expectancy for populations inside impact limit lines.

- ⚠️ **Simulation-based determination**: Mode-5 constants derived from Monte Carlo simulations of 10,000 random-attitude and slow-turn failures at 10-second intervals, comparing simulated impact distributions to theoretical Mode-5 density function.

- Relative failure-response mode probabilities across Atlas, Delta, Titan: Mode-4 response most likely (~81-86% of failures), Mode-5 ~5-15%, Modes 1-3 <1%.

- For mature launch systems, ~one-third of Mode-3 and Mode-4 responses terminate with thrusting tumble; percentage appears to be increasing in recent years.

- ⚠️ **Vehicle strength dependency**: Lower breakup qa (5,000 deg-lb/ft²) produces significantly lower uprange risks than high breakup strength (20,000 deg-lb/ft²) because low-strength vehicles break up sooner, impacting downrange of launch point.

- Recommended Mode-5 shaping constants for Atlas IIAS with B=1,000: A=3.45 (qa=5,000), A=3.20 (qa=10,000), A=2.75 (qa=20,000); similar procedure applied to Delta-GEM and Titan IV.

- Mode-5 impact range distributions from simulations match theoretical predictions excellently out to 50 miles; good agreement to 190 miles for qa=5,000 deg-lb/ft².

- Exponential filter with constant F=0.98 selected for weighting historical launch data; down-weights old data appropriately while maintaining adequate sample sizes for rare failure modes.

- Absolute failure probabilities by response mode reported to six decimal places to show differences (e.g., Atlas Mode-1: 0.000119 during 0-1 flight phase), though significance limited by small failure samples.
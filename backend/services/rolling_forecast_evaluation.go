package services

type RollingForecastResult struct {
	Method         string             `json:"method"`
	Windows        int                `json:"windows"`
	TrainingPoints int                `json:"training_points"`
	TestPoints     int                `json:"test_points"`
	Evaluation     ForecastEvaluation `json:"evaluation"`
}

func EvaluateMovingAverageRolling(
	values []float64,
	initialTrainingSize int,
	testSize int,
	window int,
	step int,
) RollingForecastResult {
	if initialTrainingSize < 2 {
		initialTrainingSize = 20
	}

	if testSize < 1 {
		testSize = 5
	}

	if step < 1 {
		step = testSize
	}

	if len(values) <= initialTrainingSize {
		return RollingForecastResult{
			Method: "moving_average",
		}
	}

	var allActual []float64
	var allPredicted []float64

	windows := 0

	for start := initialTrainingSize; start < len(values); start += step {

		end := start + testSize

		if end > len(values) {
			end = len(values)
		}

		if start >= end {
			break
		}

		train := values[:start]
		test := values[start:end]

		if len(train) < 2 ||
			len(test) == 0 {
			continue
		}

		result := ForecastMovingAverage(
			train,
			window,
			len(test),
		)

		allActual = append(
			allActual,
			test...,
		)

		allPredicted = append(
			allPredicted,
			result.Forecast...,
		)

		windows++

		if end == len(values) {
			break
		}
	}

	evaluation := EvaluateForecast(
		allActual,
		allPredicted,
	)

	return RollingForecastResult{
		Method:         "moving_average",
		Windows:        windows,
		TrainingPoints: initialTrainingSize,
		TestPoints:     len(allActual),
		Evaluation:     evaluation,
	}
}

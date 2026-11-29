package services

type BaselineEvaluationResult struct {
	Method         string             `json:"method"`
	TrainingPoints int                `json:"training_points"`
	TestPoints     int                `json:"test_points"`
	Evaluation     ForecastEvaluation `json:"evaluation"`
}

func EvaluateMovingAverageBaseline(
	values []float64,
	testSize int,
	window int,
) BaselineEvaluationResult {
	split := SplitForecastData(
		values,
		testSize,
	)

	if len(split.Train) == 0 ||
		len(split.Test) == 0 {
		return BaselineEvaluationResult{
			Method:         "moving_average",
			TrainingPoints: len(split.Train),
			TestPoints:     len(split.Test),
		}
	}

	result := ForecastMovingAverage(
		split.Train,
		window,
		len(split.Test),
	)

	evaluation := EvaluateForecast(
		split.Test,
		result.Forecast,
	)

	return BaselineEvaluationResult{
		Method:         result.Method,
		TrainingPoints: len(split.Train),
		TestPoints:     len(split.Test),
		Evaluation:     evaluation,
	}
}

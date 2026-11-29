package services

import "math"

type ForecastEvaluation struct {
	MAE     float64 `json:"mae"`
	RMSE    float64 `json:"rmse"`
	MAPE    float64 `json:"mape"`
	Samples int     `json:"samples"`
}

func EvaluateForecast(
	actual []float64,
	predicted []float64,
) ForecastEvaluation {
	if len(actual) == 0 ||
		len(predicted) == 0 {
		return ForecastEvaluation{}
	}

	count := len(actual)

	if len(predicted) < count {
		count = len(predicted)
	}

	if count == 0 {
		return ForecastEvaluation{}
	}

	var absoluteError float64
	var squaredError float64
	var percentageError float64
	var percentageSamples int

	for i := 0; i < count; i++ {
		errorValue := actual[i] - predicted[i]

		absoluteError += math.Abs(errorValue)

		squaredError += errorValue * errorValue

		if actual[i] != 0 {
			percentageError +=
				math.Abs(errorValue/actual[i]) * 100

			percentageSamples++
		}
	}

	mae := absoluteError / float64(count)

	rmse := math.Sqrt(
		squaredError / float64(count),
	)

	mape := 0.0

	if percentageSamples > 0 {
		mape =
			percentageError /
				float64(percentageSamples)
	}

	return ForecastEvaluation{
		MAE:     mae,
		RMSE:    rmse,
		MAPE:    mape,
		Samples: count,
	}
}

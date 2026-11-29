package services

type ForecastResult struct {
	Forecast []float64 `json:"forecast"`

	Method string `json:"method"`

	TrainingPoints int `json:"training_points"`
	Horizon        int `json:"horizon"`
}

func ForecastMovingAverage(
	values []float64,
	window int,
	horizon int,
) ForecastResult {
	if window < 1 {
		window = 5
	}

	if horizon < 1 {
		horizon = 1
	}

	if len(values) == 0 {
		return ForecastResult{
			Forecast:       []float64{},
			Method:         "moving_average",
			TrainingPoints: 0,
			Horizon:        horizon,
		}
	}

	if window > len(values) {
		window = len(values)
	}

	var total float64

	for i := len(values) - window; i < len(values); i++ {
		total += values[i]
	}

	average := total / float64(window)

	forecast := make(
		[]float64,
		horizon,
	)

	for i := range forecast {
		forecast[i] = average
	}

	return ForecastResult{
		Forecast:       forecast,
		Method:         "moving_average",
		TrainingPoints: len(values),
		Horizon:        horizon,
	}
}

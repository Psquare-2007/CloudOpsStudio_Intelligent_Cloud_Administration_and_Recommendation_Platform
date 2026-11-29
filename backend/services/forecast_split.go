package services

type ForecastSplit struct {
	Train []float64
	Test  []float64
}

func SplitForecastData(
	values []float64,
	testSize int,
) ForecastSplit {
	if len(values) == 0 {
		return ForecastSplit{
			Train: []float64{},
			Test:  []float64{},
		}
	}

	if testSize < 1 {
		testSize = 1
	}

	if testSize >= len(values) {
		testSize = len(values) - 1
	}

	if testSize < 1 {
		return ForecastSplit{
			Train: append([]float64{}, values...),
			Test:  []float64{},
		}
	}

	splitIndex := len(values) - testSize

	return ForecastSplit{
		Train: append(
			[]float64{},
			values[:splitIndex]...,
		),
		Test: append(
			[]float64{},
			values[splitIndex:]...,
		),
	}
}

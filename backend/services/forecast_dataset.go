package services

import (
	"time"
)

type ForecastDataset struct {
	Timestamps []time.Time
	Values     []float64
}

func BuildForecastDataset(
	points []ResampledPoint,
) ForecastDataset {
	dataset := ForecastDataset{
		Timestamps: make(
			[]time.Time,
			0,
			len(points),
		),
		Values: make(
			[]float64,
			0,
			len(points),
		),
	}

	for _, point := range points {
		dataset.Timestamps = append(
			dataset.Timestamps,
			point.Timestamp,
		)

		dataset.Values = append(
			dataset.Values,
			point.Value,
		)
	}

	return dataset
}

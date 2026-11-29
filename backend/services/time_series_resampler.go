package services

import (
	"sort"
	"time"
)

type ResampledPoint struct {
	Timestamp time.Time
	Value     float64
}

func ResampleTimeSeries(
	points []TimeSeriesPoint,
	interval time.Duration,
) []ResampledPoint {
	if len(points) == 0 {
		return []ResampledPoint{}
	}

	if interval <= 0 {
		interval = 10 * time.Second
	}

	sort.Slice(
		points,
		func(i, j int) bool {
			return points[i].Timestamp.Before(
				points[j].Timestamp,
			)
		},
	)

	buckets := make(map[int64][]float64)

	for _, point := range points {
		bucketTimestamp := point.Timestamp.Truncate(interval)

		key := bucketTimestamp.UnixNano()

		buckets[key] = append(
			buckets[key],
			point.Value,
		)
	}

	keys := make([]int64, 0, len(buckets))

	for key := range buckets {
		keys = append(keys, key)
	}

	sort.Slice(
		keys,
		func(i, j int) bool {
			return keys[i] < keys[j]
		},
	)

	result := make(
		[]ResampledPoint,
		0,
		len(keys),
	)

	for _, key := range keys {
		values := buckets[key]

		if len(values) == 0 {
			continue
		}

		var total float64

		for _, value := range values {
			total += value
		}

		result = append(
			result,
			ResampledPoint{
				Timestamp: time.Unix(0, key).UTC(),
				Value:     total / float64(len(values)),
			},
		)
	}

	return result
}

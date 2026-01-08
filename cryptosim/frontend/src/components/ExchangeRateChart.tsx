import React, { useEffect, useRef } from "react";
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  TimeScale,
  Title,
  Tooltip,
  Legend,
  type ChartConfiguration,
} from "chart.js";
import "chartjs-adapter-date-fns";
import type { Currency } from "@cryptosim/shared";

// Register once (safe to call multiple times; Chart.js de-dupes)
Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  TimeScale,
  Title,
  Tooltip,
  Legend
);

type RawDataPoint = { time: string; rate: number };
type TimePoint = { x: Date; y: number };

interface ExchangeRateChartProps {
  currency: Currency;
}

export default function ExchangeRateChart({ currency }: ExchangeRateChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<"line", TimePoint[]> | null>(null);

  function formatNumber(value: number): string {
    // Handle edge cases like 0, NaN, Infinity
    if(value === 0){
      return '0';
    }
    
    if(!Number.isFinite(value)){
      return value.toString();
    }

    const absValue = Math.abs(value);

    // For small numbers use scientific notation
    if(absValue < 0.00001){
      // toExponential() provides a compact, precise string.
      return value.toExponential(3); // Shows 4 significant digits (1 before, 3 after 'e')
    }

    // For numbers between 0.001 and 1, use a fixed number of decimal places
    if(absValue < 1){
      // toFixed() is good for small decimals, but avoid too many trailing zeros.
      // This example uses 6 decimal places, but you can adjust as needed.
      return value.toFixed(6);
    }

    // For numbers up to 100, show with up to 2 decimal places for clarity
    if(absValue < 100){
      return value.toFixed(2);
    }

    // For larger numbers, use a locale-specific format with thousands separators
    if(absValue >= 100){
      // toLocaleString() adds thousands separators for readability.
      return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
    }

    // Fallback for any other scenario
    return value.toString();
  }

  useEffect(() => {
    let isMounted = true;

    async function createConfig(){
      // Fetch the data
      const apiData: RawDataPoint[] = await fetch(`/api/crypto/history/${currency}`)
        .then(res => res.json())
        .catch(err => []);

      // Transform
      const dataPoints: TimePoint[] = apiData.map((d) => ({
        x: new Date(d.time),
        y: d.rate,
      }));

      // Determine color based on price change: green if up, red if down
      let lineColor = "rgb(75, 192, 192)"; // default cyan
      let bgColor = "rgba(75, 192, 192, 0.2)";
      if (dataPoints.length >= 2) {
        const firstValue = dataPoints[0].y;
        const lastValue = dataPoints[dataPoints.length - 1].y;
        if (lastValue > firstValue) {
          // Price went up
          lineColor = "#10b981"; // green
          bgColor = "rgba(16, 185, 129, 0.15)";
        } else if (lastValue < firstValue) {
          // Price went down
          lineColor = "#ef4444"; // red
          bgColor = "rgba(239, 68, 68, 0.15)";
        }
      }

      // Dataset
      const data = {
        datasets: [
          {
            label: `${currency} exchange rate`,
            data: dataPoints,
            borderColor: lineColor,
            backgroundColor: bgColor,
            pointRadius: 2,
            tension: 0.25,
          },
        ],
      };

      const config: ChartConfiguration<"line", TimePoint[]> = {
        type: "line",
        data,
        options: {
          responsive: true,
          // This is the key to let the canvas fill its parent size
          maintainAspectRatio: false,
          scales: {
            x: {
              type: "time",
              title: { display: true, text: "Time" },
              ticks: { autoSkip: true },
              grid: { color: "rgba(255,255,255,0.08)" },
            },
            y: {
              title: { display: true, text: "Rate" },
              ticks: {
                callback: (value) => formatNumber(Number(value)),
              },
              grid: { color: "rgba(255,255,255,0.08)" }
            },
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const y = (ctx.raw as TimePoint)?.y;
                  return `Rate: ${y?.toFixed(8)}`;
                },
              },
            },
          },
        },
      };

      return config;
    }

    async function fetchDataAndRenderChart() {
      let config = await createConfig();

      if (!isMounted || !canvasRef.current) return;

      // Destroy any prior instance
      chartRef.current?.destroy();

      // Create new
      const ctx = canvasRef.current.getContext("2d")!;
      chartRef.current = new Chart(ctx, config);
    }

    fetchDataAndRenderChart();

    const dataFetchID = setInterval(async () => {
      if(chartRef.current){
        let config = await createConfig();
        chartRef.current.data = config.data;
        chartRef.current.update("none");
      }
    }, 1000 * 30);

    // Cleanup
    return () => {
      clearInterval(dataFetchID);
      isMounted = false;
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [currency]);

  // IMPORTANT: the parent provides the height; we just fill it.
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );

}

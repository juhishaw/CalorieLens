import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';

import { useTheme } from '../lib/theme';

// SVG text otherwise falls back to a serif face on web.
const FONT = Platform.OS === 'web' ? '-apple-system, system-ui, Segoe UI, Roboto, sans-serif' : undefined;

/** Bar with a 4px rounded top, square on the baseline. */
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

/**
 * Single-series daily bar chart with an optional dashed target line.
 * Days without data (null) draw no bar. Tapping a day selects it; only the selected
 * bar carries a value label, to keep the chart quiet.
 */
export function BarChart({
  values,
  labels,
  target,
  targetLabel,
  color,
  selected,
  onSelect,
  height = 170,
  decimals = 0,
}: {
  values: (number | null)[];
  labels: string[];
  target?: number;
  targetLabel?: string;
  color: string;
  selected: number | null;
  onSelect: (i: number) => void;
  height?: number;
  /** Decimal places for the selected bar's value label. */
  decimals?: number;
}) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const top = 20;
  const bottom = 22;
  const plotH = height - top - bottom;
  const max = Math.max(1, (target ?? 0) * 1.15, ...values.map((v) => (v ?? 0) * 1.1));
  const y = (v: number) => top + plotH - (v / max) * plotH;
  const slot = width / Math.max(values.length, 1);
  const barW = Math.min(22, slot * 0.5);

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 && (
        <Svg width={width} height={height}>
          <Line x1={0} x2={width} y1={top + plotH} y2={top + plotH} stroke={t.border} strokeWidth={1} />
          {values.map((v, i) => {
            const cx = slot * i + slot / 2;
            const isSel = selected === i;
            return (
              <SvgGroupBar
                key={i}
                x={cx - barW / 2}
                top={top}
                plotH={plotH}
                barW={barW}
                yTop={v ? y(v) : null}
                color={color}
                dim={selected !== null && !isSel}
                label={labels[i]}
                labelColor={isSel ? t.text : t.muted}
                value={isSel && v !== null ? v.toLocaleString(undefined, { maximumFractionDigits: decimals, minimumFractionDigits: decimals }) : null}
                valueColor={t.text}
              />
            );
          })}
          {target ? (
            <>
              <Line
                x1={0}
                x2={width}
                y1={y(target)}
                y2={y(target)}
                stroke={t.muted}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              <SvgText x={2} y={y(target) - 5} fill={t.muted} fontSize={11} fontFamily={FONT}>
                {targetLabel ?? `Target ${target}`}
              </SvgText>
            </>
          ) : null}
        </Svg>
      )}
      {/* Hit targets: the whole day column, larger than the bar. */}
      {width > 0 &&
        values.map((v, i) => (
          <Pressable
            key={i}
            onPress={() => onSelect(i)}
            accessibilityRole="button"
            accessibilityLabel={`${labels[i]}: ${v === null ? 'nothing logged' : v.toFixed(decimals)}`}
            style={{ position: 'absolute', left: slot * i, top: 0, width: slot, height }}
          />
        ))}
    </View>
  );
}

function SvgGroupBar(p: {
  x: number;
  top: number;
  plotH: number;
  barW: number;
  yTop: number | null;
  color: string;
  dim: boolean;
  label: string;
  labelColor: string;
  value: string | null;
  valueColor: string;
}) {
  const base = p.top + p.plotH;
  return (
    <>
      {p.yTop !== null && (
        <Path d={barPath(p.x, p.yTop, p.barW, base - p.yTop)} fill={p.color} opacity={p.dim ? 0.45 : 1} />
      )}
      {p.value !== null && p.yTop !== null && (
        <SvgText x={p.x + p.barW / 2} y={p.yTop - 6} fill={p.valueColor} fontSize={12} fontWeight="700" textAnchor="middle" fontFamily={FONT}>
          {p.value}
        </SvgText>
      )}
      <SvgText x={p.x + p.barW / 2} y={base + 16} fill={p.labelColor} fontSize={11} textAnchor="middle" fontFamily={FONT}>
        {p.label}
      </SvgText>
    </>
  );
}

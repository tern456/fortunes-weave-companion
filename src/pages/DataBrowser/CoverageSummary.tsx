/** Shown when no collection is selected: how much of each kind of game fact is still unknown. */
import { Section } from '../../components/ui';
import { computeCoverage } from '../../lib/coverage';
import { useApp } from '../../state/AppProvider';

/** Coverage bars per fact plus the data and game versions. */
export function CoverageSummary() {
  const { full } = useApp();
  const coverage = computeCoverage(full);
  return (
    <Section title="What's still unknown" aside="Fill these from guides or your own game">
      <table className="w-full max-w-xl text-sm">
        <tbody>
          {coverage.map((stat) => (
            <tr className="border-b border-thread/60" key={stat.label}>
              <td className="py-1.5">{stat.label}</td>
              <td className="w-48 py-1.5">
                <div className="h-2 rounded-full bg-cloth-2">
                  <div
                    className="h-2 rounded-full bg-moss"
                    style={{
                      width: `${(stat.known / Math.max(1, stat.total)) * 100}%`,
                    }}
                  />
                </div>
              </td>
              <td className="w-20 py-1.5 text-right tabular text-ink-soft">
                {stat.known}/{stat.total}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 max-w-[70ch] text-sm text-ink-soft">
        {'Data version '}
        {full.manifest.dataVersion}
        {', game version '}
        {full.manifest.gameVersion}
        {'. '}
        {full.manifest.generatedFrom}.
      </p>
    </Section>
  );
}

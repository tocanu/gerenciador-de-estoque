import { useNavigate } from 'react-router-dom';
import { Chart } from '../components/Chart';
import { TriangleAlert, CircleCheck, Info, RefreshCw } from 'lucide-react';
import { useApp } from '../App';
import { useLoad, Loading, Empty, Stat } from '../components/ui';
import { brl, date, num, plural, whatsappLink } from '../lib/format';

const ICONS = { danger: TriangleAlert, warning: TriangleAlert, success: CircleCheck, info: Info };

export default function Dashboard() {
  const { settings } = useApp();
  const nav = useNavigate();
  const { data: d, reload, loading } = useLoad('insights.dashboard', {}, []);
  if (!d) return <Loading />;
  const t = d.today;
  const m = d.month;
  const urgent = d.alerts.filter((a) => a.level === 'danger').length;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Hoje na loja</h1>
          <div className="sub">
            {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}{urgent > 0 && `, ${plural(urgent, 'pendência urgente', 'pendências urgentes')}`}
          </div>
        </div>
        <div className="actions">
          <button className="btn" onClick={reload} disabled={loading}><RefreshCw size={16} />Atualizar</button>
                  </div>
      </div>

      <div className="grid grid-5 mb">
        <Stat lead label="Vendido hoje" value={brl(t.revenue)} trend={t.vs_last_week} foot={t.vs_last_week != null ? 'contra o mesmo dia da semana passada' : plural(t.sales, 'venda')} />
        <Stat label="Vendido no mês" value={brl(m.revenue)} trend={m.vs_prev} foot={m.vs_prev != null ? 'contra o mês passado' : plural(m.sales, 'venda')} />
        <Stat label="Projeção do mês" value={brl(m.projection)} foot="no ritmo atual de vendas" />
        <Stat label="Lucro líquido do mês" value={<span className={m.net_profit < 0 ? 'text-danger' : ''}>{brl(m.net_profit)}</span>} foot={`margem bruta ${num(m.gross_margin)}%`} />
        <Stat label="Ticket médio (mês)" value={brl(m.ticket)} foot={`${plural(m.pa, 'peça')} por venda`} />
      </div>

      <div className="grid dash">
        <div className="col" style={{ gap: 20 }}>
        <div className="card">
          <div className="card-header"><h3>Para resolver</h3></div>
          {!d.alerts.length ? <Empty>Nada pendente. Avisos de estoque baixo, contas e crediário aparecem aqui.</Empty> : (
            <div style={{ maxHeight: 460, overflowY: 'auto' }}>
              {d.alerts.map((a, i) => {
                const Icon = ICONS[a.level] || Info;
                const Row = a.link ? 'button' : 'div';
                return (
                  <Row key={i} className="insight" onClick={a.link ? () => nav(a.link) : undefined}>
                    <Icon size={19} className={`lvl-${a.level}`} aria-hidden="true" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="insight-title">{a.title}</div>
                      <div className="insight-text">{a.text}</div>
                    </div>
                  </Row>
                );
              })}
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-header"><h3>Sugestão de compra</h3><div className="actions"><button className="btn btn-ghost btn-sm" onClick={() => nav('/relatorios?tab=reposicao')}>Ver tudo</button></div></div>
          {!d.suggestions.length ? <Empty>Nenhum item vendendo rápido com estoque curto.</Empty> : (
            <table className="table table-compact">
              <thead><tr><th>Produto</th><th className="num">Estoque</th><th className="num">Acaba em</th><th className="num">Comprar</th></tr></thead>
              <tbody>{d.suggestions.map((s) => (
                <tr key={s.id}><td>{s.product_name} {[s.color, s.size].filter(Boolean).join(' ')}</td><td className="num">{s.stock}</td>
                  <td className="num"><span className={`badge ${s.coverage_days <= 7 ? 'badge-danger' : 'badge-warning'}`}>{s.stock <= 0 ? 'esgotado' : `${s.coverage_days}d`}</span></td><td className="num strong">{s.suggested_qty}</td></tr>
              ))}</tbody>
            </table>
          )}
        </div>
        </div>

        <div className="col" style={{ gap: 20 }}>
          <div className="card">
            <div className="card-header"><h3>Vendas dos últimos 30 dias</h3></div>
            <div className="card-body">
              <Chart height={190} data={d.series.map((s) => ({ label: date(s.period).slice(0, 5), net: s.net, profit: s.profit }))}
                series={[{ key: 'net', name: 'Faturamento', tone: 'a' }, { key: 'profit', name: 'Lucro', tone: 'b', line: true }]} />
            </div>
          </div>
          <div className="card">
            <div className="card-header"><h3>Mais vendidos em 30 dias</h3><div className="actions"><button className="btn btn-ghost btn-sm" onClick={() => nav('/relatorios?tab=produtos')}>Ver todos</button></div></div>
            {!d.top.length ? <Empty>Nenhuma venda nos últimos 30 dias.</Empty> : (
              <table className="table table-compact">
                <tbody>{d.top.map((p, i) => (
                  <tr key={p.id}><td className="muted" style={{ width: 24 }}>{i + 1}</td><td className="strong">{p.name}</td><td className="num">{p.qty} un.</td><td className="num">{brl(p.revenue)}</td><td className="num small muted">estoque {p.stock}</td></tr>
                ))}</tbody>
              </table>
            )}
          </div>
        <div className="card">
          <div className="card-header"><h3>Dinheiro parado em estoque</h3><div className="actions"><span className="badge badge-warning">{brl(d.stale.value)}</span><button className="btn btn-ghost btn-sm" onClick={() => nav('/relatorios?tab=encalhados')}>Ver tudo</button></div></div>
          {!d.stale.items.length ? <Empty>Nenhum produto encalhado.</Empty> : (
            <table className="table table-compact">
              <thead><tr><th>Produto</th><th className="num">Peças</th><th className="num">Parado há</th><th className="num">Custo</th><th className="num">Sugestão</th></tr></thead>
              <tbody>{d.stale.items.map((s) => (
                <tr key={s.id}><td>{s.name}</td><td className="num">{s.stock}</td><td className="num">{s.idle_days} dias</td><td className="num">{brl(s.stock_value)}</td><td className="num">{s.suggested_discount ? `${s.suggested_discount}% off` : '—'}</td></tr>
              ))}</tbody>
            </table>
          )}
        </div>
        </div>
      </div>

      {d.birthdays.length > 0 && (
        <div className="card mt">
          <div className="card-header"><h3>Aniversariantes da semana</h3><span className="muted small">Uma mensagem com um cupom traz o cliente de volta.</span></div>
          <div className="card-body row wrap">
            {d.birthdays.map((b) => (
              <a key={b.id} className="chip" href={whatsappLink(b.phone, `Feliz aniversário, ${b.name.split(' ')[0]}!  A ${settings.store_name} preparou um presente especial para você. Venha nos visitar!`) || undefined} target="_blank" rel="noreferrer">
                {b.name}, {date(b.birth_date).slice(0, 5)}
              </a>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

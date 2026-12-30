import { useProgress } from '../store/ProgressContext.jsx';
import Icon from './Icon.jsx';
import { useI18n } from '../i18n.js';

/** Floating "+XP" numbers, toast notifications and the level-up celebration. */
export default function RewardLayer() {
  const { floaters, toasts, levelUp, dismissLevelUp, dismissToast } = useProgress();
  const { t: translate } = useI18n();
  return (
    <>
      <div className="floaters" aria-hidden="true">
        {floaters.map((f) => (
          <div key={f.id} className="xp-float" style={{ left: f.x, top: f.y }}>+{f.amount} XP</div>
        ))}
      </div>

      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          t.kind === 'achievement' ? (
            <div key={t.id} className="toast toast-achievement" onClick={() => dismissToast(t.id)}>
              <div className="toast-icon gold"><Icon name={t.achievement.icon} size={22} /></div>
              <div>
                <div className="toast-kicker">{translate('Achievement unlocked')}</div>
                <div className="toast-title">{translate(t.achievement.title, t.achievement.values)}</div>
                <div className="toast-sub">{translate('+{xp} XP reward', { xp: t.achievement.reward })}</div>
              </div>
            </div>
          ) : (
            <div key={t.id} className="toast" onClick={() => dismissToast(t.id)}>
              <div className="toast-icon"><Icon name="bolt" size={22} /></div>
              <div>
                <div className="toast-title">+{t.amount} XP</div>
                <div className="toast-sub">{translate(t.label)}</div>
              </div>
            </div>
          )
        ))}
      </div>

      {levelUp && (
        <div className="levelup-backdrop" onClick={dismissLevelUp}>
          <div className="levelup" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={translate('Level up!')}>
            <div className="levelup-rays" />
            {Array.from({ length: 14 }).map((_, i) => (
              <span key={i} className="spark" style={{ '--a': `${i * (360 / 14)}deg`, '--d': `${i * 40}ms` }} />
            ))}
            <div className="levelup-badge"><Icon name="crown" size={46} /></div>
            <div className="levelup-kicker">{translate('Level up!')}</div>
            <div className="levelup-level">{translate('Level')} {levelUp.level}</div>
            <div className="levelup-name">{translate(levelUp.name)}</div>
            <p className="muted">
              {levelUp.next ? translate('{xp} XP to reach {name}.', { xp: levelUp.remaining, name: translate(levelUp.next.name) }) : translate('You reached the highest level. Legendary!')}
            </p>
            <button className="btn btn-primary" onClick={dismissLevelUp}>{translate('Keep learning')} <Icon name="right" size={18} /></button>
          </div>
        </div>
      )}
    </>
  );
}

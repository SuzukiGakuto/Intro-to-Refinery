import { i18nByLang } from '../../data';
import type { Lang, RoleId } from '../../types/data';
import { UnitIcon } from '../UnitSymbolSvg';
import { ALL_ROLES, ROLE_COLORS } from './mapConstants';

interface MapRoleFilterBarProps {
  lang: Lang;
  roleFilter: RoleId | 'all';
  onChangeRoleFilter: (role: RoleId | 'all') => void;
}

export function MapRoleFilterBar({
  lang,
  roleFilter,
  onChangeRoleFilter,
}: MapRoleFilterBarProps) {
  const t = i18nByLang[lang];
  const m = t.ui.map;

  return (
    <div
      role="group"
      aria-label={m.role_filter_aria}
      className="mb-2.5 flex flex-wrap items-center gap-1.5"
    >
      <button
        type="button"
        aria-pressed={roleFilter === 'all'}
        onClick={() => onChangeRoleFilter('all')}
        className={`min-h-[34px] rounded-md border px-3 text-xs font-medium transition-colors ${
          roleFilter === 'all'
            ? 'border-slate-900 bg-slate-900 text-white dark:border-sky-600 dark:bg-sky-700'
            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
        }`}
      >
        {m.filter_all}
      </button>
      {ALL_ROLES.map((role) => {
        const active = roleFilter === role;
        const style = ROLE_COLORS[role];
        return (
          <button
            key={role}
            type="button"
            aria-pressed={active}
            onClick={() => onChangeRoleFilter(active ? 'all' : role)}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
              active
                ? 'border-sky-700 bg-sky-50 text-sky-950 font-semibold dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <UnitIcon unitId={style.legendUnit} role={role} className="h-4 w-6 shrink-0" />
            <span>{t.roles[role]}</span>
          </button>
        );
      })}
    </div>
  );
}

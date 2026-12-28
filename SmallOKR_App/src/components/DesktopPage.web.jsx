import React from 'react';
import { useTheme } from '../state/ThemeContext';
import './workspace.css';
import './desktop.css';

export function DesktopPage({ title, actions, children, variant = '' }) {
  const { theme } = useTheme();
  return (
    <main className={'workspace desk ' + (theme.dark ? 'dark' : '')}>
      <div className={'work-wrap ' + variant}>
        <header className="page-head">
          <h1>{title}</h1>
          {actions}
        </header>
        {children}
      </div>
    </main>
  );
}

export function payload(response) {
  const { code, data } = response.data;
  if (String(code) !== '200' || data === false) throw Error('Request failed');
  return data;
}

export type Language = 'en' | 'bn';

const messages = {
  en: {
    overview: 'Overview', communities: 'Communities', dispatch: 'Dispatch', infrastructure: 'Infrastructure',
    facilities: 'Facilities', scenarios: 'Scenarios', reports: 'Reports & intake', dataQuality: 'Data quality',
    online: 'Online', offline: 'Offline', simulation: 'Historical simulation', language: 'Language',
    reachable: 'Reachable', newlyDisconnected: 'Newly disconnected', noRecentContact: 'No recent contact',
    verificationRequired: 'Verification required', resourcesAvailable: 'Resources available',
    closeRoad: 'Close road', reopenRoad: 'Reopen road', reset: 'Reset', undo: 'Undo', redo: 'Redo',
    export: 'Export', import: 'Import', print: 'Print / PDF', assign: 'Assign', approve: 'Approve',
    search: 'Search communities, roads, or facilities', save: 'Save scenario', runAnalysis: 'Run analysis',
    manualEntry: 'Manual incident entry', submit: 'Submit for review', cancel: 'Cancel', resolve: 'Resolve',
  },
  bn: {
    overview: '\u09b8\u09be\u09b0\u09b8\u0982\u0995\u09cd\u09b7\u09c7\u09aa', communities: '\u0997\u09cd\u09b0\u09be\u09ae \u0993 \u098f\u09b2\u09be\u0995\u09be',
    dispatch: '\u09a1\u09bf\u09b8\u09cd\u09af\u09be\u099a', infrastructure: '\u0985\u09ac\u0995\u09be\u09a0\u09be\u09ae\u09cb',
    facilities: '\u09b8\u09cd\u09ac\u09be\u09b8\u09cd\u09a5\u09cd\u09af\u09b8\u09c7\u09ac\u09be', scenarios: '\u09aa\u09b0\u09bf\u09b8\u09cd\u09a5\u09bf\u09a4\u09bf',
    reports: '\u09aa\u09cd\u09b0\u09a4\u09bf\u09ac\u09c7\u09a6\u09a8', dataQuality: '\u09a4\u09a5\u09cd\u09af\u09c7\u09b0 \u09ae\u09be\u09a8',
    online: '\u0985\u09a8\u09b2\u09be\u0987\u09a8', offline: '\u0985\u09ab\u09b2\u09be\u0987\u09a8',
    simulation: '\u0990\u09a4\u09bf\u09b9\u09be\u09b8\u09bf\u0995 \u09b8\u09bf\u09ae\u09c1\u09b2\u09c7\u09b6\u09a8', language: '\u09ad\u09be\u09b7\u09be',
    reachable: '\u09af\u09cb\u0997\u09be\u09af\u09cb\u0997\u09af\u09cb\u0997\u09cd\u09af',
    newlyDisconnected: '\u09a8\u09a4\u09c1\u09a8 \u09ac\u09bf\u099a\u09cd\u099b\u09bf\u09a8\u09cd\u09a8',
    noRecentContact: '\u09b8\u09be\u09ae\u09cd\u09aa\u09cd\u09b0\u09a4\u09bf\u0995 \u09af\u09cb\u0997\u09be\u09af\u09cb\u0997 \u09a8\u09c7\u0987',
    verificationRequired: '\u09af\u09be\u099a\u09be\u0987 \u09aa\u09cd\u09b0\u09af\u09bc\u09cb\u099c\u09a8',
    resourcesAvailable: '\u09aa\u09cd\u09b0\u09be\u09aa\u09cd\u09af \u09b8\u09ae\u09cd\u09aa\u09a6',
    closeRoad: '\u09b0\u09be\u09b8\u09cd\u09a4\u09be \u09ac\u09a8\u09cd\u09a7', reopenRoad: '\u09b0\u09be\u09b8\u09cd\u09a4\u09be \u0996\u09c1\u09b2\u09c1\u09a8',
    reset: '\u09b0\u09bf\u09b8\u09c7\u099f', undo: '\u09aa\u09c2\u09b0\u09cd\u09ac\u09be\u09ac\u09b8\u09cd\u09a5\u09be', redo: '\u09aa\u09c1\u09a8\u09b0\u09be\u09af\u09bc',
    export: '\u09b0\u09aa\u09cd\u09a4\u09be\u09a8\u09bf', import: '\u0986\u09ae\u09a6\u09be\u09a8\u09bf', print: '\u09ae\u09c1\u09a6\u09cd\u09b0\u09a3 / \u09aa\u09bf\u09a1\u09bf\u098f\u09ab',
    assign: '\u09ac\u09b0\u09be\u09a6\u09cd\u09a6', approve: '\u0985\u09a8\u09c1\u09ae\u09cb\u09a6\u09a8',
    search: '\u098f\u09b2\u09be\u0995\u09be, \u09b0\u09be\u09b8\u09cd\u09a4\u09be \u09ac\u09be \u09b9\u09be\u09b8\u09aa\u09be\u09a4\u09be\u09b2 \u0996\u09c1\u0981\u099c\u09c1\u09a8',
    save: '\u09aa\u09b0\u09bf\u09b8\u09cd\u09a5\u09bf\u09a4\u09bf \u09b8\u0982\u09b0\u0995\u09cd\u09b7\u09a3', runAnalysis: '\u09ac\u09bf\u09b6\u09cd\u09b2\u09c7\u09b7\u09a3 \u099a\u09be\u09b2\u09c1',
    manualEntry: '\u09b9\u09be\u09a4\u09c7 \u0998\u099f\u09a8\u09be \u09b2\u09c7\u0996\u09be', submit: '\u09aa\u09b0\u09cd\u09af\u09be\u09b2\u09cb\u099a\u09a8\u09be\u09af\u09bc \u09aa\u09be\u09a0\u09be\u09a8',
    cancel: '\u09ac\u09be\u09a4\u09bf\u09b2', resolve: '\u09b8\u09ae\u09be\u09a7\u09be\u09a8',
  },
} as const;

export type MessageKey = keyof typeof messages.en;
export function translate(language: Language, key: MessageKey): string { return messages[language][key]; }

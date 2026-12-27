const TYPES = ['feat', 'fix', 'refactor', 'perf', 'test', 'docs', 'build', 'ci', 'chore', 'security', 'revert']
const VAGUE = /^(update|updates|changes|fix bugs|initial implementation|update code|wip|misc)$/i

export default {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'description-not-vague': ({ subject }) => [
          !VAGUE.test((subject ?? '').trim()),
          'commit description is too vague; say what changed',
        ],
      },
    },
  ],
  rules: {
    'type-enum': [2, 'always', TYPES],
    'scope-empty': [2, 'never'],
    'scope-case': [2, 'always', 'kebab-case'],
    'subject-case': [0],
    'header-max-length': [2, 'always', 100],
    'description-not-vague': [2, 'always'],
  },
}

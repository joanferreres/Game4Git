const initDemo = (directory: string) => [
  `git init -b main ${directory}`,
  `cd ${directory}`,
];

const stageReadme = "git add README.md";
const firstCommit = 'git commit -m "Add README"';
const seedReadme = ["printf 'Hello\\n' > README.md", stageReadme, firstCommit];

export const gitGuideExamples = {
  gitPracticeGame: [
    [...initDemo("practice-first-commit"), "printf 'Hello\\n' > README.md", "git status --short"],
    [stageReadme, "git diff --staged", firstCommit, "git log -1 --oneline"],
  ],
  gitBranchPractice: [
    [...initDemo("practice-branches"), ...seedReadme],
    [
      "git switch -c feature/readme",
      "printf 'Setup instructions\\n' >> README.md",
      "git add README.md",
      'git commit -m "Document setup"',
      "git log --oneline main..HEAD",
    ],
    ["git switch main", "git merge --ff-only feature/readme", "git log --oneline --graph --all"],
  ],
  gitMergeConflicts: [
    [
      ...initDemo("practice-conflict"),
      ...seedReadme,
      "git switch -c feature/greeting",
      "printf 'Hello from the feature\\n' > README.md",
      'git commit -am "Change feature greeting"',
      "git switch main",
      "printf 'Hello from main\\n' > README.md",
      'git commit -am "Change main greeting"',
    ],
    ["git merge feature/greeting", "git status --short", "cat README.md"],
    [
      "printf 'Hello from main and the feature\\n' > README.md",
      "git add README.md",
      'git commit -m "Resolve README conflict"',
      "git status --short",
      "git log --oneline --graph --all",
    ],
  ],
  gitRemoteWorkflow: [
    [
      "git init --bare -b main practice-remote.git",
      ...initDemo("practice-local"),
      ...seedReadme,
      "git remote add origin ../practice-remote.git",
      "git push -u origin main",
    ],
    [
      "cd ..",
      "git clone practice-remote.git practice-teammate",
      "cd practice-teammate",
      "printf 'Team notes\\n' >> README.md",
      'git commit -am "Add team notes"',
      "git push",
    ],
    [
      "cd ../practice-local",
      "git fetch origin",
      "git log --oneline HEAD..origin/main",
      "git merge --ff-only origin/main",
    ],
  ],
  gitResetGuide: [
    [
      ...initDemo("practice-undo"),
      ...seedReadme,
      "printf 'Draft notes\\n' >> README.md",
      'git commit -am "Add draft notes"',
    ],
    [
      "git reset --soft HEAD~1",
      "git status --short",
      "git diff --staged",
      'git commit -m "Add notes"',
    ],
    ["git revert --no-edit HEAD", "git log -3 --oneline", "cat README.md"],
  ],
} satisfies Record<string, string[][]>;

export type GitGuideExampleKey = keyof typeof gitGuideExamples;

export function hasGitGuideExample(pageKey: string): pageKey is GitGuideExampleKey {
  return Object.prototype.hasOwnProperty.call(gitGuideExamples, pageKey);
}

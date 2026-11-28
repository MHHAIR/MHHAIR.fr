// How a student moves through a course. No database and no server-only import here, so the
// rules can be tested without starting the site (see tests/money.test.ts).

type LessonLike = { id?: string | null };
type ModuleLike = { lessons?: LessonLike[] | null };

/** Ids of the lessons of a chapter. A lesson without id cannot be finished, so it never blocks. */
const lessonIds = (module: ModuleLike) =>
  (module.lessons ?? []).map((lesson) => lesson.id).filter((id): id is string => typeof id === "string");

/**
 * Chapters open one after the other: a chapter is open once every lesson of the chapters before
 * it is finished. Returns the position of the last open chapter (0 = only the first one).
 */
export function lastOpenChapter(modules: ModuleLike[], completed: ReadonlySet<string>) {
  let open = 0;
  while (open < modules.length - 1 && lessonIds(modules[open]!).every((id) => completed.has(id))) open += 1;
  return open;
}

/** Position of the chapter that holds a lesson, or -1 when the lesson is not in the course. */
export function chapterOf(modules: ModuleLike[], lessonId: string) {
  return modules.findIndex((module) => lessonIds(module).includes(lessonId));
}

/** True when at least one finished lesson belongs to the second chapter or a later one. */
export function finishedBeyondFirstChapter(modules: ModuleLike[], completed: ReadonlySet<string>) {
  return modules.slice(1).some((module) => lessonIds(module).some((id) => completed.has(id)));
}

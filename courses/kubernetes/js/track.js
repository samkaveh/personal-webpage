/*
 * Anonymous statistics for the published course (Umami, no cookies). Copied to js/track.js by publish-kubernetes-course.mjs.
 * It sends a page view for the start page and each opened lesson, and an event for each step reached and each lesson finished.
 * It never sends what the learner types. To use another service, change send().
 */
(function (root) {
  'use strict';
  const { Course, Page } = root, base = location.pathname.replace(/index\.html$/, ''), seen = new Set();
  // Campaign labels of a shared link (?utm_source=...). Only the first page view carries them, and other parameters are dropped.
  const utm = new URLSearchParams([...new URLSearchParams(location.search)].filter(([k]) => k.startsWith('utm_'))).toString();
  let queue = [], view = null, label = utm && '?' + utm;
  const send = (m) => root.umami.track((p) => ({ ...p, ...m }));
  const track = (m) => { if (queue) queue.push(m); else if (root.umami) send(m); };
  const path = (id) => base + (id ? 'lesson-' + id : '');
  const show = (id) => { if (view === id) return; view = id; track({ url: path(id) + label, title: id ? `${id} ${Course.byId[id].title}` : 'The Harbour' }); label = ''; };
  const once = (id, name) => { if (seen.has(name)) return; seen.add(name); track({ url: path(id), name }); };
  const step = (id, i) => { show(id); once(id, `lesson ${id} step ${i + 1}`); };

  const { at } = Page, { mark } = Course;
  Page.at = (id, i) => { at(id, i); step(id, i); };
  Course.mark = (id) => { mark(id); once(id, `lesson ${id} finished`); };
  // start.js has already shown the first page, and its hashchange listener runs before this one.
  const home = () => { if (!root.__lesson) show(''); };
  if (root.__lesson) step(root.__lesson.l.id, root.__lesson.i); else home();
  addEventListener('hashchange', home);
  // The Umami script is deferred. If it is blocked, nothing is sent.
  addEventListener('load', () => { const q = queue; queue = null; if (root.umami) q.forEach(send); });
})(globalThis);

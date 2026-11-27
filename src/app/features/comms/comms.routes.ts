import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards';

const INBOX = 'comms.inbox|comms.manage';
const SEND = 'comms.send|comms.manage';
const MANAGE = 'comms.manage';
const TICKET = 'comms.ticket|comms.manage';

const r = (path: string, permission: string, load: () => Promise<any>, extra: Record<string, unknown> = {}) => ({
  path, canActivate: [permissionGuard], data: { permission }, loadComponent: load, ...extra,
});

/** مسیرهای /comms */
export const COMMS_ROUTES: Routes = [
  r('', SEND, () => import('./broadcasts.component').then((m) => m.BroadcastsComponent), { pathMatch: 'full' }),
  r('compose', SEND, () => import('./compose.component').then((m) => m.ComposeComponent)),
  r('broadcasts/:id', SEND, () => import('./broadcasts.component').then((m) => m.BroadcastDetailComponent)),
  r('settings', MANAGE, () => import('./comms-settings.component').then((m) => m.CommsSettingsComponent)),
  r('inbox', INBOX, () => import('./inbox.component').then((m) => m.InboxComponent)),
  r('threads/new', INBOX, () => import('./threads.component').then((m) => m.NewThreadComponent)),
  r('threads/:id', INBOX, () => import('./threads.component').then((m) => m.ThreadComponent)),
  r('tickets', TICKET, () => import('./tickets.component').then((m) => m.TicketsComponent), { pathMatch: 'full' }),
  r('tickets/:id', TICKET, () => import('./tickets.component').then((m) => m.TicketDetailComponent)),
  r('surveys', INBOX, () => import('./surveys.component').then((m) => m.SurveysComponent), { pathMatch: 'full' }),
  r('surveys/new', MANAGE, () => import('./surveys.component').then((m) => m.SurveyBuilderComponent)),
  r('surveys/:id/results', MANAGE, () => import('./surveys.component').then((m) => m.SurveyResultsComponent)),
  r('surveys/:id', INBOX, () => import('./surveys.component').then((m) => m.SurveyRespondComponent)),
  r('meetings', INBOX, () => import('./meetings.component').then((m) => m.MeetingsComponent)),
];

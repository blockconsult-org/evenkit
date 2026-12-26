import { aiSecurityEntries } from "./ai-security-entries.js";
import { boardImportEntries } from "./board-import-entries.js";
import { editorTreeEntries } from "./editor-tree-entries.js";
import { scheduleImageEntries } from "./schedule-image-entries.js";
import { searchOnboardingEntries } from "./search-onboarding-entries.js";
import { contentReportingEntries } from "./content-reporting-entries.js";
import { lazy } from "react";
import { datesEntries } from "./dates-entries.js";
import { valueFieldsEntries } from "./value-fields-entries.js";
import { remoteTableEntries } from "./remote-table-entries.js";
import { accountRecordEntries } from "./account-record-entries.js";
import { uploadsEntries } from "./uploads-entries.js";
import { commandWizardEntries } from "./command-wizard-entries.js";
import { persistentFeedbackEntries } from "./persistent-feedback-entries.js";
import { reportingEntries } from "./reporting-entries.js";

import { teamAdminEntries } from "./team-admin-entries.js";

const TeamAdminPreview = lazy(() => import("./team-admin-preview.js").then(module => ({ default: module.TeamAdminPreview })));
const DatesPreview = lazy(() => import("./dates-preview.js").then(module => ({ default: module.DatesPreview })));
const ValueFieldsPreview = lazy(() => import("./value-fields-preview.js").then(module => ({ default: module.ValueFieldsPreview })));
const RemoteTablePreview = lazy(() => import("./remote-table-preview.js").then(module => ({ default: module.RemoteTablePreview })));
const AccountRecordPreview = lazy(() => import("./account-record-preview.js").then(module => ({ default: module.AccountRecordPreview })));
const UploadsPreview = lazy(() => import("./uploads-preview.js").then(module => ({ default: module.UploadsPreview })));
const CommandWizardPreview = lazy(() => import("./command-wizard-preview.js").then(module => ({ default: module.CommandWizardPreview })));
const MediaPreviewPreview = lazy(() => import("./media-preview-preview.js").then(module => ({ default: module.MediaPreviewPreview })));
const AvatarUploadPreview = lazy(() => import("./avatar-upload-preview.js").then(module => ({ default: module.AvatarUploadPreview })));
const DocumentLibraryPreview = lazy(() => import("./document-library-preview.js").then(module => ({ default: module.DocumentLibraryPreview })));
const NotificationCenterPreview = lazy(() => import("./notification-center-preview.js").then(module => ({ default: module.NotificationCenterPreview })));
const NotificationPreferencesPreview = lazy(() => import("./notification-preferences-preview.js").then(module => ({ default: module.NotificationPreferencesPreview })));
const PersistentFeedbackPreview = lazy(() => import("./persistent-feedback-preview.js").then(module => ({ default: module.PersistentFeedbackPreview })));
const ReportingPreview = lazy(() => import("./reporting-preview.js").then(module => ({ default: module.ReportingPreview })));

const AiSecurityPreview = lazy(() => import("./ai-security-preview.js").then(module => ({ default: module.AiSecurityPreview })));
const BoardImportPreview = lazy(() => import("./board-import-preview.js").then(module => ({ default: module.BoardImportPreview })));
const EditorTreePreview = lazy(() => import("./editor-tree-preview.js").then(module => ({ default: module.EditorTreePreview })));
const ScheduleImagePreview = lazy(() => import("./schedule-image-preview.js").then(module => ({ default: module.ScheduleImagePreview })));
const SearchOnboardingPreview = lazy(() => import("./search-onboarding-preview.js").then(module => ({ default: module.SearchOnboardingPreview })));
const ContentReportingPreview = lazy(() => import("./content-reporting-preview.js").then(module => ({ default: module.ContentReportingPreview })));

export function RoadmapPreview({ id }: { id: string }) {
  if (id === "file-preview") return <MediaPreviewPreview />;
  if (id === "avatar-upload") return <AvatarUploadPreview />;
  if (id === "document-library") return <DocumentLibraryPreview />;
  if (id === "notification-center") return <NotificationCenterPreview />;
  if (id === "notification-preferences") return <NotificationPreferencesPreview />;
  if (persistentFeedbackEntries.some(entry => entry.id === id)) return <PersistentFeedbackPreview key={id} id={id} />;
  if (datesEntries.some(entry => entry.id === id)) return <DatesPreview id={id} />;
  if (valueFieldsEntries.some(entry => entry.id === id)) return <ValueFieldsPreview id={id} />;
  if (remoteTableEntries.some(entry => entry.id === id)) return <RemoteTablePreview id={id} />;
  if (accountRecordEntries.some(entry => entry.id === id)) return <AccountRecordPreview id={id} />;
  if (uploadsEntries.some(entry => entry.id === id)) return <UploadsPreview id={id} />;
  if (commandWizardEntries.some(entry => entry.id === id)) return <CommandWizardPreview id={id} />;
  if (teamAdminEntries.some(entry => entry.id === id)) return <TeamAdminPreview id={id} />;
  if (reportingEntries.some(entry => entry.id === id)) return <ReportingPreview id={id} />;
  if (aiSecurityEntries.some(entry => entry.id === id)) return <AiSecurityPreview key={id} id={id} />;
  if (boardImportEntries.some(entry => entry.id === id)) return <BoardImportPreview key={id} id={id} />;
  if (editorTreeEntries.some(entry => entry.id === id)) return <EditorTreePreview key={id} id={id} />;
  if (scheduleImageEntries.some(entry => entry.id === id)) return <ScheduleImagePreview key={id} id={id} />;
  if (searchOnboardingEntries.some(entry => entry.id === id)) return <SearchOnboardingPreview key={id} id={id} />;
  if (contentReportingEntries.some(entry => entry.id === id)) return <ContentReportingPreview key={id} id={id} />;
  return null;
}

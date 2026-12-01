import React, { useRef, useState } from "react";
import ReactDOM from "react-dom";
import { useIntl } from "react-intl";
import {
  Button,
  Checkbox,
  InlineLoading,
  InlineNotification,
  Modal,
} from "@carbon/react";
import { ReturnFocus } from "./returnFocus";
import { useOnline } from "./OfflineNotice";
import { serverUnreachable } from "../utils/requestOutcome";

const confirmKeys = {
  preliminary: {
    title: "microbiology.release.partial.confirmTitle",
    confirm: "microbiology.release.partial.confirm",
    body: "microbiology.release.partial.confirmBody",
  },
  final: {
    title: "microbiology.release.final.confirmTitle",
    confirm: "microbiology.release.final.confirm",
    body: "microbiology.release.final.confirmBody",
  },
  amended: {
    title: "microbiology.release.amended.confirmTitle",
    confirm: "microbiology.m6.amendedRelease",
    body: "microbiology.release.final.confirmBody",
  },
};

export default function CaseReleaseActions({
  detail,
  service,
  readiness,
  onReleased,
  partialReady,
}) {
  const intl = useIntl();
  const online = useOnline();
  const [releaseType, setReleaseType] = useState(null);
  const dialog = useRef(null);
  const open = releaseType !== null;
  const [summary, setSummary] = useState(null);
  const [confirmIncoming, setConfirmIncoming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const pendingIncomingIds = readiness?.pendingIncomingIds || [];
  const blocked = !readiness || !readiness.finalReleaseReady;
  const finalLabel = detail.amendmentOpen
    ? intl.formatMessage({ id: "microbiology.m6.amendedRelease" })
    : blocked && readiness
      ? intl.formatMessage(
          { id: "microbiology.release.final.missingCount" },
          { count: (readiness.blockers || []).length },
        )
      : intl.formatMessage({ id: "microbiology.m6.finalRelease" });
  // i18n-keys: microbiology.m6.blocker.*, microbiology.m6.field.*
  const blockerLabel = (blocker) => {
    const [code, field] = blocker.split(":");
    if (code === "CLINICAL_FIELD_REQUIRED") {
      return intl.formatMessage(
        { id: "microbiology.m6.blocker.fieldRequired" },
        {
          field: intl.formatMessage({
            id: `microbiology.m6.field.${field}`,
          }),
        },
      );
    }
    const label = intl.formatMessage({ id: `microbiology.m6.blocker.${code}` });
    const detailLabel = readiness?.blockerLabels?.[blocker];
    return detailLabel ? `${label}: ${detailLabel}` : label;
  };

  const preliminary = releaseType === "preliminary";
  const needsIncomingConfirmation =
    !preliminary && pendingIncomingIds.length > 0;
  const failureTitle = intl.formatMessage({
    id: serverUnreachable(error?.response)
      ? "microbiology.case.serverUnreachable"
      : "microbiology.release.failed",
  });

  const openDialog = (type) => {
    setReleaseType(type);
    setSummary(null);
    setConfirmIncoming(false);
    setError(null);
    Promise.all([
      service.getReport(detail.id),
      service.getReportVersions(detail.id),
    ])
      .then(([report, versions]) =>
        setSummary({
          count: report.validatedResults,
          version: versions.length + 1,
        }),
      )
      .catch((loadError) => setError(loadError));
  };

  const confirmRelease = async () => {
    setBusy(true);
    setError(null);
    try {
      await service.releaseReport(
        detail.id,
        releaseType,
        preliminary ? [] : pendingIncomingIds,
      );
      await onReleased?.();
      setReleaseType(null);
    } catch (releaseError) {
      setError(releaseError);
      setTimeout(() =>
        dialog.current?.querySelector(".cds--btn--secondary")?.focus(),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div>
        {detail.canWrite && !detail.amendmentOpen && (
          <Button
            kind="tertiary"
            size="sm"
            disabled={busy || !online || !readiness || !partialReady}
            onClick={() => openDialog("preliminary")}
          >
            {intl.formatMessage({ id: "microbiology.m6.partialRelease" })}
          </Button>
        )}
        {detail.canValidate && (
          <Button
            size="sm"
            disabled={busy || !online || blocked}
            onClick={() =>
              openDialog(detail.amendmentOpen ? "amended" : "final")
            }
          >
            {finalLabel}
          </Button>
        )}
      </div>
      {error && !open && (
        <InlineNotification kind="error" title={failureTitle} hideCloseButton />
      )}
      {open && <ReturnFocus />}
      {open &&
        ReactDOM.createPortal(
          <Modal
            ref={dialog}
            open
            selectorPrimaryFocus=".cds--btn--secondary"
            modalHeading={intl.formatMessage({
              id: confirmKeys[releaseType].title,
            })}
            primaryButtonText={intl.formatMessage({
              id: confirmKeys[releaseType].confirm,
            })}
            secondaryButtonText={intl.formatMessage({
              id: "common.cancel",
            })}
            primaryButtonDisabled={
              busy ||
              !online ||
              !summary ||
              (needsIncomingConfirmation && !confirmIncoming)
            }
            onRequestClose={() => setReleaseType(null)}
            onSecondarySubmit={() => setReleaseType(null)}
            onRequestSubmit={confirmRelease}
          >
            {summary ? (
              <p>
                {intl.formatMessage(
                  { id: confirmKeys[releaseType].body },
                  { count: summary.count, version: summary.version },
                )}
              </p>
            ) : (
              <InlineLoading
                description={intl.formatMessage({ id: "common.loading" })}
              />
            )}
            {needsIncomingConfirmation && (
              <Checkbox
                id="confirm-incoming-release"
                aria-label={intl.formatMessage({
                  id: "microbiology.incoming.confirmRelease",
                })}
                labelText={intl.formatMessage({
                  id: "microbiology.incoming.confirmRelease",
                })}
                checked={confirmIncoming}
                onChange={(_, { checked }) => setConfirmIncoming(checked)}
              />
            )}
            {error && (
              <InlineNotification
                kind="error"
                title={failureTitle}
                hideCloseButton
              />
            )}
            {(error?.response?.blockers || []).length > 0 && (
              <ul>
                {error.response.blockers.map((blocker) => (
                  <li key={blocker}>{blockerLabel(blocker)}</li>
                ))}
              </ul>
            )}
          </Modal>,
          document.body,
        )}
    </>
  );
}

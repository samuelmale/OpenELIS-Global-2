package org.openelisglobal.microbiology.service;

import org.openelisglobal.microbiology.valueholder.MicroCase;
import org.openelisglobal.microbiology.valueholder.MicroCaseFinalReleaseState;
import org.openelisglobal.microbiology.valueholder.MicroCaseStage;
import org.openelisglobal.microbiology.valueholder.MicroCaseStatus;

public final class MicroCaseMutationGuard {

    private MicroCaseMutationGuard() {
    }

    public static void requireMutable(MicroCase microCase) {
        String reason = lockReason(microCase);
        if (reason != null) {
            throw new MicroCaseLockedException(reason);
        }
    }

    public static String lockReason(MicroCase microCase) {
        if (microCase.getStatus() == MicroCaseStatus.CANCELLED || microCase.getStatus() == MicroCaseStatus.REJECTED
                || MicroCaseStage.REJECTED.name().equals(microCase.getStage())) {
            return "TERMINAL_CASE_LOCKED";
        }
        if (MicroCaseStage.AMENDED.name().equals(microCase.getStage())
                && MicroCaseFinalReleaseState.AMENDMENT_IN_PROGRESS.name().equals(microCase.getFinalReleaseState())) {
            return null;
        }
        if (MicroCaseStage.FINAL_RELEASED.name().equals(microCase.getStage())
                || MicroCaseFinalReleaseState.FINAL_RELEASED.name().equals(microCase.getFinalReleaseState())) {
            return "FINAL_CASE_LOCKED";
        }
        return null;
    }
}

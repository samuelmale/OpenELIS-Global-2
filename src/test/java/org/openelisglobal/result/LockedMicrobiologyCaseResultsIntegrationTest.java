package org.openelisglobal.result;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import java.util.List;
import org.junit.Test;
import org.openelisglobal.BaseWebContextSensitiveTest;
import org.openelisglobal.analysis.valueholder.Analysis;
import org.openelisglobal.microbiology.dao.MicroCaseAnalysisDAO;
import org.openelisglobal.microbiology.dao.MicroCaseDAO;
import org.openelisglobal.microbiology.fixture.MicrobiologyTestFixtures;
import org.openelisglobal.microbiology.service.MicroCaseService;
import org.openelisglobal.microbiology.valueholder.MicroCase;
import org.openelisglobal.microbiology.valueholder.MicroCaseAnalysis;
import org.openelisglobal.microbiology.valueholder.MicroCaseFinalReleaseState;
import org.openelisglobal.microbiology.valueholder.MicroCaseRole;
import org.openelisglobal.microbiology.valueholder.MicroCaseStage;
import org.openelisglobal.result.action.util.ResultsLoadUtility;
import org.openelisglobal.result.service.ResultService;
import org.openelisglobal.result.valueholder.Result;
import org.openelisglobal.sampleitem.valueholder.SampleItem;
import org.openelisglobal.test.beanItems.TestResultItem;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

public class LockedMicrobiologyCaseResultsIntegrationTest extends BaseWebContextSensitiveTest {

    @Autowired
    private MicrobiologyTestFixtures fixtures;

    @Autowired
    private MicroCaseService caseService;

    @Autowired
    private MicroCaseDAO caseDAO;

    @Autowired
    private MicroCaseAnalysisDAO caseAnalysisDAO;

    @Autowired
    private ResultsLoadUtility resultsLoadUtility;

    @Autowired
    private ResultService resultService;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    public void aSavedResultNamesItsMicrobiologyCaseOnlyOnceTheCaseIsFinalReleased() {
        fixtures.ensureRequiredWorkflowStatuses();
        SampleItem sampleItem = fixtures.createSampleWithSampleItem("OGCLOCK");
        MicroCase microCase = caseService.createOrGetCase(sampleItem.getId(), fixtures.createMethodId(),
                fixtures.defaultUserId());
        Analysis saved = linkedAnalysis(microCase, sampleItem);
        Result result = new Result();
        result.setAnalysis(saved);
        result.setSysUserId(fixtures.defaultUserId());
        result.setResultType("N");
        result.setValue("1");
        result.setIsReportable("Y");
        resultService.insert(result);
        Analysis unsaved = linkedAnalysis(microCase, sampleItem);

        assertNull(row(saved).getLockedMicrobiologyCaseId());

        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            MicroCase persisted = caseDAO.getForUpdate(microCase.getId());
            persisted.setStage(MicroCaseStage.FINAL_RELEASED.name());
            persisted.setFinalReleaseState(MicroCaseFinalReleaseState.FINAL_RELEASED.name());
            caseDAO.update(persisted);
        });

        assertEquals(microCase.getId(), row(saved).getLockedMicrobiologyCaseId());
        assertNull(row(unsaved).getLockedMicrobiologyCaseId());
    }

    private Analysis linkedAnalysis(MicroCase microCase, SampleItem sampleItem) {
        Analysis analysis = fixtures.createAnalysis(sampleItem, fixtures.createCatalogTest());
        MicroCaseAnalysis link = new MicroCaseAnalysis();
        link.setCaseId(microCase.getId());
        link.setAnalysisId(analysis.getId());
        link.setCaseRole(MicroCaseRole.CULTURE);
        link.setPlacement("INITIAL");
        caseAnalysisDAO.insert(link);
        return analysis;
    }

    private TestResultItem row(Analysis analysis) {
        return resultsLoadUtility.getGroupedTestsForAnalysisList(List.of(analysis), true).stream()
                .filter(item -> analysis.getId().equals(item.getAnalysisId())).findFirst().orElseThrow();
    }
}

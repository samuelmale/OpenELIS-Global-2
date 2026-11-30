package org.openelisglobal.microbiology.service;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.io.ByteArrayOutputStream;
import java.util.List;
import org.junit.Test;
import org.openelisglobal.BaseWebContextSensitiveTest;
import org.openelisglobal.microbiology.form.MicroPatientReportForm;
import org.openelisglobal.testsupport.PdfText;
import org.openpdf.text.Document;
import org.openpdf.text.Font;
import org.openpdf.text.PageSize;
import org.openpdf.text.pdf.PdfWriter;

public class MicroEnvironmentalCertificateRowsTest extends BaseWebContextSensitiveTest {

    @Test
    public void anIntermediateReadingPrintsTheWordingOfItsRunsStandard() throws Exception {
        var report = new MicroPatientReportForm();
        report.labUnitName = "Water";
        report.isolates.add(new MicroPatientReportForm.Isolate("i", "ISO-1", "Pseudomonas aeruginosa",
                List.of(new MicroPatientReportForm.Susceptibility("a", "Ceftazidime", "a", "run", "1", "mg/L",
                        "INTERMEDIATE", "EUCAST", "2026", "EXACT"),
                        new MicroPatientReportForm.Susceptibility("b", "Cefepime", "b", "run", "1", "mg/L",
                                "INTERMEDIATE", "CLSI", "2026", "EXACT")),
                2));
        var pdf = new ByteArrayOutputStream();
        var document = new Document(PageSize.A4);
        PdfWriter.getInstance(document, pdf);
        document.open();
        MicroEnvironmentalCertificateRows.append(document, List.of(report), new Font(), new Font());
        document.close();

        String text = PdfText.of(pdf.toByteArray()).replaceAll("\\s+", " ");

        assertTrue(text, text.contains("Ceftazidime 1 mg/L Susceptible, increased"));
        assertTrue(text, text.contains("exposure"));
        assertFalse(text, text.contains("Ceftazidime 1 mg/L Intermediate"));
        assertTrue(text, text.contains("Cefepime 1 mg/L Intermediate CLSI 2026"));
    }
}

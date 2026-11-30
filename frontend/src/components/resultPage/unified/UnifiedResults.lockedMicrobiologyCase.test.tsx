import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { IntlProvider } from "react-intl";
import messages from "../../../languages/en.json";

const { utilsMock } = vi.hoisted(() => ({
  utilsMock: {
    getFromOpenElisServer: vi.fn(),
    postToOpenElisServerJsonResponse: vi.fn(),
    postToOpenElisServerFormData: vi.fn(),
    deleteFromOpenElisServer: vi.fn(),
  },
}));

vi.mock("../../utils/Utils", () => utilsMock);

vi.mock("../../layout/Layout", () => ({
  NotificationContext: React.createContext({
    notificationVisible: false,
    setNotificationVisible: vi.fn(),
    addNotification: vi.fn(),
  }),
  ConfigurationContext: React.createContext({
    configurationProperties: { allowResultRejection: "false" },
  }),
}));

vi.mock("../../common/CustomNotification", () => ({
  AlertDialog: () => <div />,
  NotificationKinds: { success: "success", error: "error", warning: "warning" },
}));

vi.mock("../../esignature/ESignatureButton", () => ({
  __esModule: true,
  default: ({ children, onSign, disabled, meaning }: any) => (
    <button
      type="button"
      data-testid="save-button"
      data-meaning={meaning}
      disabled={disabled}
      onClick={() => onSign({})}
    >
      {children}
    </button>
  ),
  SignatureMeaning: {
    AUTHORED: "AUTHORED",
    MODIFIED: "MODIFIED",
    VALIDATED_AND_RELEASED: "VALIDATED_AND_RELEASED",
    REJECTED: "REJECTED",
  },
}));

vi.mock("../../common/PageBreadCrumb", () => ({ default: () => <div /> }));

import UnifiedResults from "./UnifiedResults";
import { chooseLabUnit } from "./chooseLabUnit.test-utils";

const worklistRow = (overrides = {}) => ({
  id: "r-71",
  analysisId: "60",
  testResultComponentId: "c-n2",
  accessionNumber: "DEV0126000000000032",
  testName: "COVID-19 PCR N2 (Ct)",
  resultType: "N",
  resultValue: "33",
  rawResultValue: "33.7",
  reportingDecimalPlaces: 0,
  analysisStatusId: "4",
  analysisLastupdated: "1700000000000",
  normalRange: "",
  sampleType: "Respiratory Swab",
  ...overrides,
});

const LAB_UNITS = [
  { id: "165", value: "Molecular Biology", domain: "CLINICAL" },
];
const STATUSES = [
  { id: "4", value: "Not started" },
  { id: "15", value: "Accepted by technician" },
  { id: "6", value: "Results final" },
  { id: "7", value: "Not accepted by biologist" },
];

const wireServer = (rows: any[]) => {
  utilsMock.getFromOpenElisServer.mockImplementation(
    (endPoint: string, callback: any) => {
      if (endPoint === "/rest/results-entry/lab-units")
        return callback(LAB_UNITS);
      if (endPoint === "/rest/analysis-status-types") return callback(STATUSES);
      if (endPoint.startsWith("/rest/LogbookResults"))
        return callback({ testResult: rows });
      return callback([]);
    },
  );
};

const renderPage = async (rows = [worklistRow()]) => {
  wireServer(rows);
  const utils = render(
    <IntlProvider locale="en" messages={messages}>
      <UnifiedResults />
    </IntlProvider>,
  );
  chooseLabUnit("Molecular Biology");
  expect(
    screen.getByRole("table", { name: "Results worklist" }),
  ).toBeInTheDocument();
  expect(document.querySelector("tbody tr")).not.toBeNull();
  return utils;
};

describe("results in a locked microbiology case", () => {
  beforeEach(() => {
    cleanup();
    utilsMock.getFromOpenElisServer.mockReset();
    window.localStorage.clear();
  });

  it("offers no Edit and points to the case's amendments instead", async () => {
    await renderPage([worklistRow({ lockedMicrobiologyCaseId: "case-9" })]);

    expect(screen.queryByRole("button", { name: /Edit/i })).toBeNull();
    expect(
      screen.getByRole("link", {
        name: messages["results.microbiologyCaseLocked"],
      }),
    ).toHaveAttribute("href", "/Microbiology/cases/case-9?section=amendment");
  });
});

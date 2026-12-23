import type { ReactNode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "styled-components";
import { vi } from "vitest";
import theme from "assets/styles/theme";
import { Company } from "modules/user/domain/User";
import { AuthContext } from "sections/auth/AuthContext/AuthContext";
import { CompanyContext } from "sections/company/CompanyContext/CompanyContext";
import { ContactContext } from "sections/contact/ContactContext/ContactContext";
import { PlansContext } from "sections/plans/PlansContext/PlansContext";
import CompanyDetailPage from "./CompanyDetailPage";

vi.mock("sections/shared/hooks/useActions/useActions", () => ({
  default: () => ({
    handleIsDialogOpen: vi.fn(),
  }),
}));

vi.mock("sections/shared/components/DashboardTable/DashboardTable", () => ({
  default: () => null,
}));

vi.mock(
  "sections/company/components/CompanyDetailData/CompanyDetailData",
  () => ({
    default: () => null,
  }),
);

vi.mock("sections/plans/components/PlanForm/PlanForm", () => ({
  default: () => null,
}));

vi.mock(
  "sections/shared/components/DialogDeleteConfirm/DialogDeleteConfirm",
  () => ({
    default: () => null,
  }),
);

vi.mock("sections/shared/components/ReusableModal/ReusableModal", () => ({
  default: ({
    openModal,
    children,
  }: {
    openModal: boolean;
    children: ReactNode;
  }) => (openModal ? <div>{children}</div> : null),
}));

const planSaveErrorMessage =
  "Los datos del cliente se han guardado, pero el plan no. Revisa el plan y la fecha de inicio e inténtalo de nuevo.";

const company = {
  id: 205,
  nif: "B12345678",
  company: "Acme",
  company_name: "Acme SL",
  description: "Una empresa",
  phone: "600000000",
  web: "",
  name: "Ana",
  email: "ana@acme.test",
  company_comments: "",
  image: "",
  socialMedia: [],
  contacts: [],
  users: [],
  plan: {
    start_date: "01-01-2026",
    plan_id: 1,
    comments: "",
    billing: "Mensual",
    plan_name: "Basico",
  },
} as unknown as Company;

const renderDetailPage = ({
  updateCompanyPlanPeriod,
  getCompany = vi.fn(),
  getPlan = vi.fn(),
}: {
  updateCompanyPlanPeriod: ReturnType<typeof vi.fn>;
  getCompany?: ReturnType<typeof vi.fn>;
  getPlan?: ReturnType<typeof vi.fn>;
}) => {
  const editCompanyCms = vi.fn().mockResolvedValue({
    success: true,
    data: company,
    message: "ok",
  });

  render(
    <MemoryRouter initialEntries={["/cliente/205"]}>
      <ThemeProvider theme={theme}>
        <AuthContext.Provider
          value={{ user: { id: 1, type: "Nomade" } } as never}
        >
          <CompanyContext.Provider
            value={
              {
                getCompany,
                company,
                loading: false,
                editCompanyCms,
                getCompaniesStatusBadge: vi.fn(),
                isSuccess: false,
              } as never
            }
          >
            <PlansContext.Provider
              value={
                {
                  getPlan,
                  plan: {},
                  updateCompanyPlanPeriod,
                } as never
              }
            >
              <ContactContext.Provider
                value={
                  {
                    contact_types: [],
                    getAllContactTypes: vi.fn(),
                  } as never
                }
              >
                <Routes>
                  <Route path="/cliente/:id" element={<CompanyDetailPage />} />
                </Routes>
              </ContactContext.Provider>
            </PlansContext.Provider>
          </CompanyContext.Provider>
        </AuthContext.Provider>
      </ThemeProvider>
    </MemoryRouter>,
  );

  return { editCompanyCms, getCompany, getPlan };
};

const openEditFormAndSave = async (
  user: ReturnType<typeof userEvent.setup>,
) => {
  await user.click(screen.getByRole("button", { name: "Editar Cliente" }));
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
};

describe("Given the CompanyDetailPage edit flow", () => {
  test("Then a company-plan response { success: true, plan: {} } closes the form", async () => {
    const updateCompanyPlanPeriod = vi.fn().mockResolvedValue({
      success: true,
      plan: {},
    });
    const user = userEvent.setup({ delay: null });
    renderDetailPage({ updateCompanyPlanPeriod });

    await openEditFormAndSave(user);

    await waitFor(() => {
      expect(updateCompanyPlanPeriod).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Guardar cambios" }),
      ).not.toBeInTheDocument();
    });
  });

  test("Then a company-plan response { success: false } keeps the form open with the plan warning", async () => {
    const updateCompanyPlanPeriod = vi.fn().mockResolvedValue({
      success: false,
    });
    const getCompany = vi.fn();
    const getPlan = vi.fn();
    const user = userEvent.setup({ delay: null });
    renderDetailPage({ updateCompanyPlanPeriod, getCompany, getPlan });

    const getCompanyCallsOnMount = getCompany.mock.calls.length;
    const getPlanCallsOnMount = getPlan.mock.calls.length;

    await openEditFormAndSave(user);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(planSaveErrorMessage);
    });
    expect(
      screen.getByRole("button", { name: "Guardar cambios" }),
    ).toBeInTheDocument();
    expect(getCompany.mock.calls.length).toBe(getCompanyCallsOnMount);
    expect(getPlan.mock.calls.length).toBe(getPlanCallsOnMount);
  });

  test("Then a rejected company-plan request keeps the form open with the plan warning", async () => {
    const updateCompanyPlanPeriod = vi
      .fn()
      .mockRejectedValue(new Error("network"));
    const getCompany = vi.fn();
    const getPlan = vi.fn();
    const user = userEvent.setup({ delay: null });
    renderDetailPage({ updateCompanyPlanPeriod, getCompany, getPlan });

    const getCompanyCallsOnMount = getCompany.mock.calls.length;
    const getPlanCallsOnMount = getPlan.mock.calls.length;

    await openEditFormAndSave(user);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(planSaveErrorMessage);
    });
    expect(
      screen.getByRole("button", { name: "Guardar cambios" }),
    ).toBeInTheDocument();
    expect(getCompany.mock.calls.length).toBe(getCompanyCallsOnMount);
    expect(getPlan.mock.calls.length).toBe(getPlanCallsOnMount);
  });
});

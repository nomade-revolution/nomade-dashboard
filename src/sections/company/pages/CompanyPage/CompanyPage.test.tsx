import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { CompanyContext } from "sections/company/CompanyContext/CompanyContext";
import CompaniesPage from "./CompanyPage";
import {
  mockCompanyContextValue,
  renderPageOnRoute,
} from "sections/shared/utils/testUtils/listPageSearchTestUtils";

vi.mock("sections/shared/components/DashboardTable/DashboardTable", () => ({
  default: ({
    headerSections,
  }: {
    headerSections: Array<{ name: string; sortTag: string }>;
  }) => (
    <table>
      <thead>
        <tr>
          {headerSections.map((section) => (
            <th key={section.name}>
              <button type="button" disabled={!section.sortTag}>
                {section.name}
              </button>
            </th>
          ))}
        </tr>
      </thead>
    </table>
  ),
}));
vi.mock(
  "sections/shared/components/DashboardCardListMobile/DashboardCardListMobile",
  () => ({
    default: () => null,
  }),
);

const renderCompanyPage = (
  getCompaniesPaginated: ReturnType<typeof vi.fn>,
  initialEntry = "/clientes/page/1",
  contextOverrides: Record<string, unknown> = {},
) =>
  renderPageOnRoute(
    "/clientes/page/:page",
    initialEntry,
    <CompanyContext.Provider
      value={{
        ...mockCompanyContextValue(getCompaniesPaginated),
        ...contextOverrides,
      }}
    >
      <CompaniesPage />
    </CompanyContext.Provider>,
  );

const openFilters = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Filtros" }));
};

const chooseSelectOption = async (label: string, option: string) => {
  await userEvent.click(screen.getByLabelText(label));
  await userEvent.click(screen.getByRole("option", { name: option }));
};

describe("Given the CompanyPage", () => {
  describe("When the user searches and goes to page 2", () => {
    test("Then the URL and getCompaniesPaginated keep the search filter", async () => {
      const getCompaniesPaginated = vi.fn();
      const { router } = renderCompanyPage(getCompaniesPaginated);

      await userEvent.type(
        screen.getByPlaceholderText("Buscar clientes"),
        "Maria Vallespi",
      );
      await userEvent.click(
        screen.getByRole("button", { name: "Buscar clientes" }),
      );

      await waitFor(() => {
        expect(router.state.location.search).toContain("search=Maria");
      });
      await waitFor(() => {
        expect(getCompaniesPaginated).toHaveBeenCalledWith(
          1,
          10,
          expect.objectContaining({
            order: [{ by: "created_at", dir: "DESC" }],
            filters: expect.objectContaining({ search: "Maria Vallespi" }),
          }),
        );
      });

      await userEvent.click(screen.getByLabelText("Go to page 2"));

      await waitFor(() => {
        expect(router.state.location.pathname).toContain("/clientes/page/2");
        expect(router.state.location.search).toContain("search=Maria");
      });
      await waitFor(() => {
        expect(getCompaniesPaginated).toHaveBeenCalledWith(
          2,
          10,
          expect.objectContaining({
            order: [{ by: "created_at", dir: "DESC" }],
            filters: expect.objectContaining({ search: "Maria Vallespi" }),
          }),
        );
      });
    });
  });

  describe("When the clients list loads", () => {
    test("Then it requests created_at descending when no column sort is set", async () => {
      const getCompaniesPaginated = vi.fn();
      renderCompanyPage(getCompaniesPaginated);

      await waitFor(() => {
        expect(getCompaniesPaginated).toHaveBeenCalledWith(1, 10, {
          order: [{ by: "created_at", dir: "DESC" }],
        });
      });
    });

    test("Then page 2 keeps the default newest-first order", async () => {
      const getCompaniesPaginated = vi.fn();
      renderCompanyPage(getCompaniesPaginated, "/clientes/page/2");

      await waitFor(() => {
        expect(getCompaniesPaginated).toHaveBeenCalledWith(2, 10, {
          order: [{ by: "created_at", dir: "DESC" }],
        });
      });
    });

    test("Then a selected column sort is sent instead of the default", async () => {
      const getCompaniesPaginated = vi.fn();
      renderCompanyPage(getCompaniesPaginated, "/clientes/page/1", {
        orderCompanies: { sortTag: "company_status", direction: "ASC" },
      });

      await waitFor(() => {
        expect(getCompaniesPaginated).toHaveBeenCalledWith(1, 10, {
          order: [{ by: "company_status", dir: "ASC" }],
        });
      });
    });
  });

  describe("When the user filters by plan and status", () => {
    test("Then choosing plan Pendiente puts it in the URL and in filters.plans", async () => {
      const getCompaniesPaginated = vi.fn();
      const { router } = renderCompanyPage(getCompaniesPaginated);

      await openFilters();
      await chooseSelectOption("Filtrar por plan", "Pendiente");

      await waitFor(() => {
        expect(router.state.location.search).toContain("plan=Pendiente");
      });
      await waitFor(() => {
        expect(getCompaniesPaginated).toHaveBeenCalledWith(
          1,
          10,
          expect.objectContaining({
            filters: expect.objectContaining({ plans: ["Pendiente"] }),
          }),
        );
      });
      expect(screen.getByLabelText("Filtrar por plan")).toBeInTheDocument();
      expect(screen.getByLabelText("Filtrar por status")).toBeInTheDocument();
    });

    test("Then plan, status and search are all sent in the request", async () => {
      const getCompaniesPaginated = vi.fn();
      renderCompanyPage(
        getCompaniesPaginated,
        "/clientes/page/1?search=Alpha&plan=Básico&status=Pausa",
      );

      await waitFor(() => {
        expect(getCompaniesPaginated).toHaveBeenCalledWith(
          1,
          10,
          expect.objectContaining({
            filters: {
              search: "Alpha",
              plans: ["Básico"],
              statuses: ["Pausa"],
            },
          }),
        );
      });
    });

    test("Then changing a filter from page 2 returns to page 1 and pagination keeps the filters", async () => {
      const getCompaniesPaginated = vi.fn();
      const { router } = renderCompanyPage(
        getCompaniesPaginated,
        "/clientes/page/2?plan=Básico",
      );

      await openFilters();
      await chooseSelectOption("Filtrar por status", "Pausa");

      await waitFor(() => {
        expect(router.state.location.pathname).toContain("/clientes/page/1");
        expect(decodeURIComponent(router.state.location.search)).toContain(
          "plan=Básico",
        );
        expect(router.state.location.search).toContain("status=Pausa");
      });

      await userEvent.click(screen.getByLabelText("Go to page 2"));

      await waitFor(() => {
        expect(router.state.location.pathname).toContain("/clientes/page/2");
        expect(decodeURIComponent(router.state.location.search)).toContain(
          "plan=Básico",
        );
        expect(router.state.location.search).toContain("status=Pausa");
      });
      await waitFor(() => {
        expect(getCompaniesPaginated).toHaveBeenCalledWith(
          2,
          10,
          expect.objectContaining({
            filters: expect.objectContaining({
              plans: ["Básico"],
              statuses: ["Pausa"],
            }),
          }),
        );
      });
    });

    test("Then removing a chip deletes only that filter", async () => {
      const getCompaniesPaginated = vi.fn();
      const { router } = renderCompanyPage(
        getCompaniesPaginated,
        "/clientes/page/1?plan=Básico&status=Pausa",
      );

      expect(screen.getByText("Plan: Básico")).toBeInTheDocument();
      expect(screen.getByText("Status: Pausa")).toBeInTheDocument();

      await userEvent.click(
        screen.getByRole("button", { name: "Quitar filtro de plan" }),
      );

      await waitFor(() => {
        expect(router.state.location.search).not.toContain("plan=");
        expect(router.state.location.search).toContain("status=Pausa");
      });
      expect(screen.queryByText("Plan: Básico")).not.toBeInTheDocument();
      expect(screen.getByText("Status: Pausa")).toBeInTheDocument();
    });

    test("Then an unknown plan in the URL is ignored", async () => {
      const getCompaniesPaginated = vi.fn();
      renderCompanyPage(getCompaniesPaginated, "/clientes/page/1?plan=foo");

      await waitFor(() => {
        expect(getCompaniesPaginated).toHaveBeenCalledWith(1, 10, {
          order: [{ by: "created_at", dir: "DESC" }],
        });
      });
      expect(screen.queryByText(/Plan:/)).not.toBeInTheDocument();
    });

    test("Then an empty filtered result shows the no-match message", async () => {
      const getCompaniesPaginated = vi.fn();
      renderCompanyPage(
        getCompaniesPaginated,
        "/clientes/page/1?plan=Pendiente",
      );

      expect(
        await screen.findByText(
          "No hay clientes que coincidan con los filtros aplicados",
        ),
      ).toBeInTheDocument();
    });

    test("Then Cliente and Status are not sortable and Fecha de alta is", async () => {
      const getCompaniesPaginated = vi.fn();
      renderCompanyPage(getCompaniesPaginated);

      expect(
        screen.getByRole("button", { name: "Cliente", hidden: true }),
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Status", hidden: true }),
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Fecha de alta", hidden: true }),
      ).toBeEnabled();
    });
  });
});

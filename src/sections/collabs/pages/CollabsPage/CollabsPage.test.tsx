import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "styled-components";
import {
  createMemoryRouter,
  Outlet,
  RouterProvider,
  useParams,
} from "react-router-dom";
import { vi } from "vitest";
import theme from "assets/styles/theme";
import { FullOffer } from "modules/offers/domain/Offer";
import { FullCollab } from "modules/collabs/domain/Collabs";
import { CollabsRepository } from "modules/collabs/domain/CollabsRepository";
import { Company } from "modules/user/domain/User";
import { AuthContext } from "sections/auth/AuthContext/AuthContext";
import { CollabsContextProvider } from "sections/collabs/CollabsContext/CollabsContext";
import { CompanyContext } from "sections/company/CompanyContext/CompanyContext";
import CompanyDetailData from "sections/company/components/CompanyDetailData/CompanyDetailData";
import { InfluencerContext } from "sections/influencer/InfluencerContext/InfluencerContext";
import { FilterParams } from "sections/shared/interfaces/interfaces";
import { HttpResponseInterface } from "@core";
import CollabsPage from "./CollabsPage";

vi.mock("sections/shared/components/DashboardTable/DashboardTable", () => ({
  default: ({
    bodySections,
  }: {
    bodySections: Array<{ company?: string; influencer_name?: string }>;
  }) => (
    <table data-testid="collabs-table">
      <tbody>
        {bodySections.map((collab, index) => (
          <tr key={index}>
            <td>{collab.company}</td>
            <td>{collab.influencer_name}</td>
          </tr>
        ))}
      </tbody>
    </table>
  ),
}));

vi.mock(
  "sections/shared/components/DashboardCardListMobile/DashboardCardListMobile",
  () => ({
    default: () => null,
  }),
);

vi.mock("sections/collabs/components/CollabsForm/CollabsForm", () => ({
  default: () => null,
}));

type CollabsListResponse = HttpResponseInterface<{
  colabs: FullCollab[];
  pagination: { current_page: number; last_page: number; per_page: number };
}>;

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

interface PendingCollabsRequest {
  page: number;
  per_page: number;
  params: FilterParams;
  deferred: Deferred<CollabsListResponse>;
}

const CLIENT_ID = 196;
const CLIENT_NAME = "Hotel Cliente";
const OTHER_CLIENT_NAME = "Otra Empresa";

const createDeferred = <T,>(): Deferred<T> => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const createCollab = (
  id: number,
  company: string,
  companyId: number,
): FullCollab =>
  ({
    id,
    company,
    company_id: companyId,
    influencer_name: `Influencer ${id}`,
    day: "01-01-2026",
    time: "12:00",
    guests: 2,
    type: "Restaurant",
    state: { id: 1, name: "Pendiente", type: "pending", created_at: "" },
  }) as FullCollab;

const successResponse = (
  colabs: FullCollab[],
  page = 1,
): CollabsListResponse => ({
  success: true,
  message: "",
  data: {
    colabs,
    pagination: { current_page: page, last_page: page, per_page: 10 },
  },
});

const clientCompany = {
  id: CLIENT_ID,
  company: CLIENT_NAME,
  company_name: CLIENT_NAME,
  name: CLIENT_NAME,
  nif: "B00000000",
  phone: "600000000",
  web: "https://example.test",
  description: "Cliente de prueba",
  image: "",
  socialMedia: [],
  type: "Company",
  address: { address: "Calle Test 1" },
  company_comments: "",
} as unknown as Company;

const ClientDetailRoute = () => {
  const { id } = useParams();
  return (
    <CompanyDetailData
      company={{ ...clientCompany, id: Number(id) } as Company}
    />
  );
};

const createFakeCollabsRepository = () => {
  const pendingRequests: PendingCollabsRequest[] = [];

  const repository = {
    getAllCollabs: vi.fn(
      (page: number, per_page: number, params: FilterParams) => {
        const deferred = createDeferred<CollabsListResponse>();
        pendingRequests.push({ page, per_page, params, deferred });
        return deferred.promise;
      },
    ),
    deleteCollab: vi.fn(),
    updateCollabHistoryState: vi.fn(),
    getRejectedCollabReasons: vi.fn(),
    getCollab: vi.fn(),
    createCollab: vi.fn(),
    exportCollabs: vi.fn(),
    editCollabById: vi.fn(),
    pushHistoryState: vi.fn(),
    updateCollabNotes: vi.fn(),
    getCollabsBadge: vi.fn(),
  };

  return {
    repository: repository as unknown as CollabsRepository<FullOffer[]>,
    pendingRequests,
    getAllCollabs: repository.getAllCollabs,
  };
};

const renderCollabsFlow = ({
  initialEntry,
  fetchCompanyById = vi.fn().mockResolvedValue(clientCompany),
  companies = [] as Company[],
}: {
  initialEntry: string;
  fetchCompanyById?: ReturnType<typeof vi.fn>;
  companies?: Company[];
}) => {
  const fakeRepo = createFakeCollabsRepository();

  const router = createMemoryRouter(
    [
      {
        path: "/",
        element: (
          <AuthContext.Provider
            value={
              {
                user: { id: 1, type: "Nomade", name: "Nomade", email: "" },
                token: "token",
                selectedCompany: 0,
              } as never
            }
          >
            <CompanyContext.Provider
              value={
                {
                  companies,
                  fetchCompanyById,
                  getCompaniesWithParams: vi.fn(),
                } as never
              }
            >
              <InfluencerContext.Provider
                value={
                  {
                    influencers: [],
                    getInfluencersWithParams: vi.fn(),
                  } as never
                }
              >
                <CollabsContextProvider repository={fakeRepo.repository}>
                  <Outlet />
                </CollabsContextProvider>
              </InfluencerContext.Provider>
            </CompanyContext.Provider>
          </AuthContext.Provider>
        ),
        children: [
          { path: "/cliente/:id", element: <ClientDetailRoute /> },
          { path: "/collabs/page/:page", element: <CollabsPage /> },
        ],
      },
    ],
    { initialEntries: [initialEntry] },
  );

  const view = render(
    <ThemeProvider theme={theme}>
      <RouterProvider router={router} />
    </ThemeProvider>,
  );

  return { router, fetchCompanyById, ...fakeRepo, ...view };
};

const waitForRequestCount = async (
  getAllCollabs: { mock: { calls: unknown[] } },
  count: number,
) => {
  await waitFor(() => {
    expect(getAllCollabs.mock.calls).toHaveLength(count);
  });
};

const getTable = () => screen.getByTestId("collabs-table");

const getCompanyChip = () =>
  screen.getByText("Empresa").closest(".filters__filter") as HTMLElement;

const resolveRequest = async (
  request: PendingCollabsRequest,
  response: CollabsListResponse,
) => {
  await act(async () => {
    request.deferred.resolve(response);
  });
};

describe("Given the collabs list opened from a client page", () => {
  test("Then Ver Collabs makes a single filtered request and puts the client in the URL", async () => {
    const { getAllCollabs, pendingRequests, router } = renderCollabsFlow({
      initialEntry: `/cliente/${CLIENT_ID}`,
    });

    await userEvent.click(screen.getByRole("button", { name: "Ver Collabs" }));

    await waitForRequestCount(getAllCollabs, 1);
    expect(getAllCollabs).toHaveBeenCalledWith(
      1,
      10,
      expect.objectContaining({
        filters: expect.objectContaining({ company_id: CLIENT_ID }),
      }),
    );
    expect(router.state.location.pathname).toBe("/collabs/page/1");
    expect(router.state.location.search).toBe(`?client=${CLIENT_ID}`);

    await resolveRequest(
      pendingRequests[0],
      successResponse([createCollab(1, CLIENT_NAME, CLIENT_ID)]),
    );

    expect(
      await within(await screen.findByTestId("collabs-table")).findByText(
        CLIENT_NAME,
      ),
    ).toBeInTheDocument();
  });

  test("Then the table shows the last requested collabs when responses arrive in reverse order", async () => {
    const { getAllCollabs, pendingRequests, router } = renderCollabsFlow({
      initialEntry: "/collabs/page/1",
    });

    await waitForRequestCount(getAllCollabs, 1);

    await act(async () => {
      await router.navigate(`/collabs/page/1?client=${CLIENT_ID}`);
    });
    await waitForRequestCount(getAllCollabs, 2);

    await resolveRequest(
      pendingRequests[1],
      successResponse([createCollab(2, CLIENT_NAME, CLIENT_ID)]),
    );
    expect(
      await within(await screen.findByTestId("collabs-table")).findByText(
        CLIENT_NAME,
      ),
    ).toBeInTheDocument();

    await resolveRequest(
      pendingRequests[0],
      successResponse([
        createCollab(2, CLIENT_NAME, CLIENT_ID),
        createCollab(3, OTHER_CLIENT_NAME, 10),
      ]),
    );

    await waitFor(() => {
      expect(within(getTable()).getByText(CLIENT_NAME)).toBeInTheDocument();
      expect(
        within(getTable()).queryByText(OTHER_CLIENT_NAME),
      ).not.toBeInTheDocument();
    });
  });

  test("Then going back after Ver Collabs returns to the client page", async () => {
    const { getAllCollabs, pendingRequests, router } = renderCollabsFlow({
      initialEntry: `/cliente/${CLIENT_ID}`,
    });

    await userEvent.click(screen.getByRole("button", { name: "Ver Collabs" }));
    await waitForRequestCount(getAllCollabs, 1);
    await resolveRequest(
      pendingRequests[0],
      successResponse([createCollab(1, CLIENT_NAME, CLIENT_ID)]),
    );
    expect(
      await within(await screen.findByTestId("collabs-table")).findByText(
        CLIENT_NAME,
      ),
    ).toBeInTheDocument();

    await act(async () => {
      await router.navigate(-1);
    });

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/cliente/${CLIENT_ID}`);
    });
    expect(
      screen.getByRole("button", { name: "Ver Collabs" }),
    ).toBeInTheDocument();
  });

  test.each([
    {
      name: "success false",
      fail: async (request: PendingCollabsRequest) => {
        await act(async () => {
          request.deferred.resolve({
            success: false,
            message: "error",
          } as CollabsListResponse);
        });
      },
    },
    {
      name: "rejected promise",
      fail: async (request: PendingCollabsRequest) => {
        await act(async () => {
          request.deferred.reject(new Error("network"));
        });
      },
    },
  ])(
    "Then a failed load on page 2 ($name) shows an alert without looping requests",
    async ({ fail }) => {
      const { getAllCollabs, pendingRequests, router } = renderCollabsFlow({
        initialEntry: `/collabs/page/2?client=${CLIENT_ID}`,
      });

      await waitForRequestCount(getAllCollabs, 1);
      await fail(pendingRequests[0]);

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "No se han podido cargar las collabs. Recarga la página para volver a intentarlo.",
      );
      expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();

      await waitFor(() => {
        expect(getAllCollabs).toHaveBeenCalledTimes(1);
        expect(router.state.location.pathname).toBe("/collabs/page/2");
        expect(router.state.location.search).toBe(`?client=${CLIENT_ID}`);
      });
    },
  );

  test("Then a direct visit with client filter shows the chip name, clearing it loads every collab and back restores the filter", async () => {
    const fetchCompanyById = vi.fn().mockResolvedValue(clientCompany);
    const { getAllCollabs, pendingRequests, router } = renderCollabsFlow({
      initialEntry: `/collabs/page/1?client=${CLIENT_ID}`,
      fetchCompanyById,
      companies: [],
    });

    await waitForRequestCount(getAllCollabs, 1);
    expect(getAllCollabs).toHaveBeenCalledWith(
      1,
      10,
      expect.objectContaining({
        filters: expect.objectContaining({ company_id: CLIENT_ID }),
      }),
    );
    await resolveRequest(
      pendingRequests[0],
      successResponse([createCollab(1, CLIENT_NAME, CLIENT_ID)]),
    );

    expect(await screen.findByText("Empresa")).toBeInTheDocument();
    await waitFor(() => {
      expect(
        within(getCompanyChip()).getByText(CLIENT_NAME),
      ).toBeInTheDocument();
    });
    expect(fetchCompanyById).toHaveBeenCalledWith(CLIENT_ID);

    await userEvent.click(getCompanyChip().querySelector("button")!);

    await waitFor(() => {
      expect(router.state.location.search).toBe("");
    });
    await waitForRequestCount(getAllCollabs, 2);
    expect(getAllCollabs).toHaveBeenLastCalledWith(
      1,
      10,
      expect.objectContaining({
        filters: expect.not.objectContaining({ company_id: CLIENT_ID }),
      }),
    );

    await resolveRequest(
      pendingRequests[1],
      successResponse([
        createCollab(1, CLIENT_NAME, CLIENT_ID),
        createCollab(3, OTHER_CLIENT_NAME, 10),
      ]),
    );
    expect(
      await within(await screen.findByTestId("collabs-table")).findByText(
        OTHER_CLIENT_NAME,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Empresa")).not.toBeInTheDocument();

    await act(async () => {
      await router.navigate(-1);
    });

    await waitFor(() => {
      expect(router.state.location.search).toBe(`?client=${CLIENT_ID}`);
    });
    await waitForRequestCount(getAllCollabs, 3);
    await resolveRequest(
      pendingRequests[2],
      successResponse([createCollab(1, CLIENT_NAME, CLIENT_ID)]),
    );

    expect(await screen.findByText("Empresa")).toBeInTheDocument();
    await waitFor(() => {
      expect(
        within(getCompanyChip()).getByText(CLIENT_NAME),
      ).toBeInTheDocument();
    });
  });
});

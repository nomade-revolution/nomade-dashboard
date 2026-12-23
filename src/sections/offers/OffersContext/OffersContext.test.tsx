import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { FullOffer } from "modules/offers/domain/Offer";
import { OffersRepository } from "modules/offers/domain/OffersRepository";
import { AuthContext } from "sections/auth/AuthContext/AuthContext";
import { OffersContextProvider } from "./OffersContext";
import { useOffersContext } from "./useOffersContext";

const listedOffer = {
  id: 10,
  active: true,
  company: "Acme",
  description: "Cena para dos",
} as unknown as FullOffer;

const activationError =
  "No se puede activar una oferta sin fotos. Añade al menos una foto y vuelve a intentarlo.";

const Probe = () => {
  const { offers, error, loading, isSuccess, getAllOffers, modifyOffer } =
    useOffersContext();

  return (
    <>
      <div data-testid="offer-active">
        {offers[0] ? String(offers[0].active) : "none"}
      </div>
      <div data-testid="error">{error ?? ""}</div>
      <div data-testid="loading">{String(loading)}</div>
      <div data-testid="success">{String(isSuccess)}</div>
      <button
        type="button"
        onClick={() => getAllOffers(1, 10, { filters: {} })}
      >
        load
      </button>
      <button
        type="button"
        onClick={() => {
          const formData = new FormData();
          formData.append("active", "1");
          void modifyOffer(formData, 10);
        }}
      >
        activate
      </button>
    </>
  );
};

const listResponse = {
  success: true,
  data: {
    offers: [listedOffer],
    pagination: { current_page: 1, last_page: 1, per_page: 10 },
  },
  message: "ok",
};

const renderProvider = (repository: OffersRepository<FullOffer[]>) =>
  render(
    <AuthContext.Provider value={{ token: "token" } as never}>
      <OffersContextProvider repository={repository}>
        <Probe />
      </OffersContextProvider>
    </AuthContext.Provider>,
  );

const flushPromises = async () => {
  await act(async () => {
    await Promise.resolve();
  });
};

describe("Given modifyOffer", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("When the API returns 422 with errors.active, Then the error is shown and the listed offer stays unchanged", async () => {
    const getAllOffers = vi.fn().mockResolvedValue(listResponse);
    const editOffer = vi.fn().mockResolvedValue({
      success: false,
      message: "The given data was invalid.",
      errors: { active: [activationError] },
    });
    const repository = {
      getAllOffers,
      editOffer,
    } as unknown as OffersRepository<FullOffer[]>;

    renderProvider(repository);

    await userEvent.click(screen.getByRole("button", { name: "load" }));
    await waitFor(() => {
      expect(screen.getByTestId("offer-active")).toHaveTextContent("true");
    });

    await userEvent.click(screen.getByRole("button", { name: "activate" }));

    await waitFor(() => {
      expect(screen.getByTestId("error")).toHaveTextContent(activationError);
    });
    expect(screen.getByTestId("offer-active")).toHaveTextContent("true");
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
  });

  test("When modifyOffer succeeds, Then isSuccess is false after 3 seconds", async () => {
    vi.useFakeTimers();
    const editOffer = vi.fn().mockResolvedValue({
      success: true,
      data: { ...listedOffer, active: false },
      message: "ok",
    });
    const repository = {
      getAllOffers: vi.fn().mockResolvedValue(listResponse),
      editOffer,
    } as unknown as OffersRepository<FullOffer[]>;

    renderProvider(repository);

    fireEvent.click(screen.getByRole("button", { name: "activate" }));
    await flushPromises();

    expect(screen.getByTestId("success")).toHaveTextContent("true");

    act(() => {
      vi.advanceTimersByTime(2999);
    });
    expect(screen.getByTestId("success")).toHaveTextContent("true");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByTestId("success")).toHaveTextContent("false");
  });

  test("When modifyOffer returns 422, Then the error stays at 7 seconds and disappears at 8", async () => {
    vi.useFakeTimers();
    const editOffer = vi.fn().mockResolvedValue({
      success: false,
      message: "The given data was invalid.",
      errors: { active: [activationError] },
    });
    const repository = {
      getAllOffers: vi.fn().mockResolvedValue(listResponse),
      editOffer,
    } as unknown as OffersRepository<FullOffer[]>;

    renderProvider(repository);

    fireEvent.click(screen.getByRole("button", { name: "activate" }));
    await flushPromises();

    expect(screen.getByTestId("error")).toHaveTextContent(activationError);

    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(screen.getByTestId("error")).toHaveTextContent(activationError);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId("error")).toHaveTextContent("");
  });

  test("When a success is followed by a 422 two seconds later, Then the error is still visible 7 seconds after the failure", async () => {
    vi.useFakeTimers();
    const editOffer = vi
      .fn()
      .mockResolvedValueOnce({
        success: true,
        data: { ...listedOffer, active: false },
        message: "ok",
      })
      .mockResolvedValueOnce({
        success: false,
        message: "The given data was invalid.",
        errors: { active: [activationError] },
      });
    const repository = {
      getAllOffers: vi.fn().mockResolvedValue(listResponse),
      editOffer,
    } as unknown as OffersRepository<FullOffer[]>;

    renderProvider(repository);

    fireEvent.click(screen.getByRole("button", { name: "activate" }));
    await flushPromises();
    expect(screen.getByTestId("success")).toHaveTextContent("true");

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    fireEvent.click(screen.getByRole("button", { name: "activate" }));
    await flushPromises();
    expect(screen.getByTestId("error")).toHaveTextContent(activationError);

    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(screen.getByTestId("error")).toHaveTextContent(activationError);
  });

  test("When modifyOffer rejects, Then loading returns to false and the generic error is shown", async () => {
    const editOffer = vi.fn().mockRejectedValue(new Error("network"));
    const repository = {
      getAllOffers: vi.fn().mockResolvedValue(listResponse),
      editOffer,
    } as unknown as OffersRepository<FullOffer[]>;

    renderProvider(repository);

    await userEvent.click(screen.getByRole("button", { name: "activate" }));

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("error")).toHaveTextContent(
      "No se ha podido guardar la oferta.",
    );
  });
});

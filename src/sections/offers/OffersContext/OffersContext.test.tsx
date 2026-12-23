import { render, screen, waitFor } from "@testing-library/react";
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
  const { offers, error, loading, getAllOffers, modifyOffer } =
    useOffersContext();

  return (
    <>
      <div data-testid="offer-active">
        {offers[0] ? String(offers[0].active) : "none"}
      </div>
      <div data-testid="error">{error ?? ""}</div>
      <div data-testid="loading">{String(loading)}</div>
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

describe("Given modifyOffer", () => {
  test("When the API returns 422 with errors.active, Then the error is shown and the listed offer stays unchanged", async () => {
    const getAllOffers = vi.fn().mockResolvedValue({
      success: true,
      data: {
        offers: [listedOffer],
        pagination: { current_page: 1, last_page: 1, per_page: 10 },
      },
      message: "ok",
    });
    const editOffer = vi.fn().mockResolvedValue({
      success: false,
      message: "The given data was invalid.",
      errors: { active: [activationError] },
    });
    const repository = {
      getAllOffers,
      editOffer,
    } as unknown as OffersRepository<FullOffer[]>;

    render(
      <AuthContext.Provider value={{ token: "token" } as never}>
        <OffersContextProvider repository={repository}>
          <Probe />
        </OffersContextProvider>
      </AuthContext.Provider>,
    );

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
});

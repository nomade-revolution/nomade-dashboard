import "@testing-library/jest-dom";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { vi } from "vitest";
import LeadDialog from "./LeadDialog";

const { sendLinkForLead, navigate } = vi.hoisted(() => ({
  sendLinkForLead: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("sections/leads/LeadsContext/useLeadsContext", () => ({
  useLeadsContext: () => ({
    sendLinkForLead,
  }),
}));

vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );

  return {
    ...actual,
    useNavigate: () => navigate,
  };
});

const handleClose = vi.fn();

const renderDialog = () =>
  render(<LeadDialog open handleClose={handleClose} leadId={42} />);

const createDeferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
};

describe("Given a LeadDialog component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sendLinkForLead.mockReset();
    navigate.mockReset();
    handleClose.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  test("Then several clicks while the request is pending send the link only once", async () => {
    const deferred = createDeferred<{ success: boolean }>();
    sendLinkForLead.mockReturnValue(deferred.promise);

    renderDialog();

    const sendButton = screen.getByRole("button", { name: "Enviar" });
    fireEvent.click(sendButton);
    fireEvent.click(sendButton);
    fireEvent.click(sendButton);

    expect(sendLinkForLead).toHaveBeenCalledTimes(1);
    expect(sendLinkForLead).toHaveBeenCalledWith(42);
    expect(screen.getByRole("button", { name: "Enviando…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
  });

  test("Then Escape does not close the dialog while the request is pending", async () => {
    const deferred = createDeferred<{ success: boolean }>();
    sendLinkForLead.mockReturnValue(deferred.promise);

    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Enviando…" })).toBeDisabled();
    });

    fireEvent.keyDown(screen.getByRole("dialog"), {
      key: "Escape",
      code: "Escape",
    });

    expect(handleClose).not.toHaveBeenCalled();
  });

  test("Then a successful send closes the dialog, reloads after 500 ms and ignores further clicks", async () => {
    sendLinkForLead.mockResolvedValue({ success: true });

    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => {
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    expect(navigate).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith(0);
    });

    fireEvent.click(screen.getByRole("button", { name: "Enviando…" }));

    expect(sendLinkForLead).toHaveBeenCalledTimes(1);
  });

  test("Then a failed response shows an error, keeps the dialog open and allows retry", async () => {
    sendLinkForLead.mockResolvedValue({ success: false });

    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(
      await screen.findByText(
        "No se ha podido enviar el link. Inténtalo de nuevo.",
      ),
    ).toBeInTheDocument();
    expect(handleClose).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();

    sendLinkForLead.mockResolvedValue({ success: true });
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => {
      expect(sendLinkForLead).toHaveBeenCalledTimes(2);
    });
    expect(
      screen.queryByText("No se ha podido enviar el link. Inténtalo de nuevo."),
    ).not.toBeInTheDocument();
  });

  test("Then a rejected request shows a connection error and allows retry", async () => {
    sendLinkForLead.mockRejectedValue(new TypeError("Failed to fetch"));

    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(
      await screen.findByText(
        "No hemos podido confirmar el envío. Comprueba tu conexión e inténtalo de nuevo.",
      ),
    ).toBeInTheDocument();
    expect(handleClose).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();

    sendLinkForLead.mockResolvedValue({ success: true });
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => {
      expect(sendLinkForLead).toHaveBeenCalledTimes(2);
    });
    expect(
      screen.queryByText(
        "No hemos podido confirmar el envío. Comprueba tu conexión e inténtalo de nuevo.",
      ),
    ).not.toBeInTheDocument();
  });
});

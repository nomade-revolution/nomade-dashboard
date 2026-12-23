import * as React from "react";
import { useRef, useState } from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Slide from "@mui/material/Slide";
import { TransitionProps } from "@mui/material/transitions";
import { Box } from "@mui/material";
import { GoAlert } from "react-icons/go";
import { useLeadsContext } from "sections/leads/LeadsContext/useLeadsContext";
import { useNavigate } from "react-router-dom";
import theme from "assets/styles/theme";

const Transition = React.forwardRef(function Transition(
  props: TransitionProps & {
    children: React.ReactElement;
  },
  ref: React.Ref<unknown>,
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

interface DialogDeleteConfirmProps {
  open: boolean;
  handleClose: () => void;
  leadId: number;
}

export default function LeadDialog({
  open,
  handleClose,
  leadId,
}: DialogDeleteConfirmProps) {
  const { sendLinkForLead } = useLeadsContext();
  const navigate = useNavigate();
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSendingRef = useRef(false);
  const shownError = error;

  const handleDialogClose = () => {
    if (isSendingRef.current) {
      return;
    }
    setError(null);
    handleClose();
  };

  const handleSend = async () => {
    if (isSendingRef.current) {
      return;
    }

    isSendingRef.current = true;
    setIsSending(true);
    setError(null);

    try {
      const response = await sendLinkForLead(leadId);

      if (response.success === true) {
        handleClose();
        setTimeout(() => {
          navigate(0);
        }, 500);
        return;
      }

      setError("No se ha podido enviar el link. Inténtalo de nuevo.");
      isSendingRef.current = false;
      setIsSending(false);
    } catch {
      setError(
        "No hemos podido confirmar el envío. Comprueba tu conexión e inténtalo de nuevo.",
      );
      isSendingRef.current = false;
      setIsSending(false);
    }
  };

  return (
    <div>
      <Dialog
        open={open}
        TransitionComponent={Transition}
        keepMounted
        onClose={handleDialogClose}
        sx={{}}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <GoAlert />
          Alerta
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            ¿Quieres enviar el link de registro a este lead?
          </DialogContentText>
          {shownError && (
            <Box
              component="p"
              role="alert"
              sx={{
                mt: 2,
                mb: 0,
                color: theme.fontsColors.error,
                fontWeight: 700,
                fontSize: "14px",
              }}
            >
              {shownError}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleSend}
            sx={{ color: "#000", fontWeight: 700 }}
            disabled={isSending}
          >
            {isSending ? "Enviando…" : "Enviar"}
          </Button>

          <Button
            onClick={handleDialogClose}
            sx={{ color: "#000", fontWeight: 700 }}
            disabled={isSending}
          >
            Cancelar
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

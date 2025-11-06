
"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import JsSIP from "jssip";
import { RTCSession } from "jssip/lib/RTCSession";
import { UserFormData } from "@/lib/user-form-schemas";
import { useAppDispatch } from "@/app/store/hooks";
import { webphoneActions } from "@/app/store/webphoneSlice";
import AutoDialer from "@/components/crm/autodailer/AudioDailer";

type WebPhoneContextType = {
  ua: JsSIP.UA | null;
  call: (target: string) => void;
  hangUp: () => void;
  isRegistered: boolean;
  mute: () => void;
  unmute: () => void;
  hold: () => void;
  unhold: () => void;
  setOutputVolume?: (v: number) => void,
  resumeAudio?: () => Promise<void>,
};

const WebPhoneContext = createContext<WebPhoneContextType>({
  ua: null,
  call: () => { },
  hangUp: () => { },
  isRegistered: false,
  mute: () => { },
  unmute: () => { },
  hold: () => { },
  unhold: () => { },
  setOutputVolume: (v: number) => { },
  resumeAudio: async () => { },
});

export const useWebPhone = () => useContext(WebPhoneContext);

export const WebPhoneProvider = ({ children }: { children: React.ReactNode }) => {
  const [ua, setUa] = useState<JsSIP.UA | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const sessionRef = useRef<RTCSession | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);;
  const dispatch = useAppDispatch();

  // Prevent hydration issues
  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted || typeof window === "undefined") return;

    const userJson = localStorage.getItem("user");
    if (!userJson) {
      window.location.href = "login"
      return;
    }

    const user: UserFormData = JSON.parse(userJson);
    console.log("🌸 Loaded user:", user);

    const socket = new JsSIP.WebSocketInterface(
      `${process.env.NEXT_PUBLIC_ASTERISK_PROTOCOL}://${process.env.NEXT_PUBLIC_ASTERISK_URL}${process.env.NEXT_PUBLIC_ASTERISK_PATH}`
    );

    const configuration = {
      sockets: [socket],
      uri: `sip:${user.sipUser}@${process.env.NEXT_PUBLIC_ASTERISK_URL}`,
      password: user.sipPass,
      registrar_server: null,
      session_timers: false,
    };

    const userAgent = new JsSIP.UA(configuration);
    setUa(userAgent);

    userAgent.on("registered", () => {
      console.log("Registered")
      dispatch(webphoneActions.setRegistered(true));
      dispatch(webphoneActions.setStatus("Registered"));
    });

    userAgent.on("unregistered", () => {
      dispatch(webphoneActions.setRegistered(false));
      dispatch(webphoneActions.setStatus("Not registered"));
    });


    userAgent.on("newRTCSession", (data) => {
      const session = data.session;
      sessionRef.current = session;
      function safePlay(el: HTMLAudioElement) {
        const p = el.play();
        if (p && typeof p.catch === "function") {
          p.catch((err: any) => {
            // Ignore benign aborts caused by quick source changes
            if (err?.name === "AbortError") return;

            // Autoplay policy—will need a user gesture later
            if (/NotAllowedError/i.test(err?.name) || /autoplay/i.test(err?.message)) {
              console.debug("Autoplay blocked; resume after user gesture.");
              return;
            }

            console.warn("Audio play() failed:", err);
          });
        }
      }
      // Attach remote audio once the RTCPeerConnection exists

      session.on("peerconnection", (e) => {
        const peerconnection = e.peerconnection
        peerconnection.addEventListener("track", (event) => {
          if (event.track.kind === "audio" && audioRef.current) {
            const remoteStream = new MediaStream()
            remoteStream.addTrack(event.track)
            audioRef.current.srcObject = remoteStream
            audioRef.current.play().catch((error) => {
              console.error("Error playing audio:", error)
            })
          }
        })
      })


      // Your existing state updates...
      session.on("progress", () => {
        dispatch(webphoneActions.setCallState("ringing"));
        dispatch(webphoneActions.setStatus("Ringing…"));
      });

      session.on("accepted", () => {
        dispatch(webphoneActions.setCallState("in-call"));
        dispatch(webphoneActions.setStatus("In call"));
        // Retry play after a user gesture (e.g., pressing Call)
        audioRef.current?.play().catch((e) => {
          console.log(e);
          console.log("Autoplay blocked; will retry on user gesture");
        });
      });

      session.on("ended", () => {
        dispatch(webphoneActions.setCallState("ended"));
        dispatch(webphoneActions.setStatus("Call ended"));
        // Clean up audio element
        if (audioRef.current) {
          audioRef.current.pause();
          (audioRef.current as any).srcObject = null;
        }
      });

      // If you auto-answer incoming calls, leave this as-is:
      if (data.originator === "remote") {
        session.answer({ mediaConstraints: { audio: true, video: false } });
      }
    });

    const timer = window.setInterval(() => dispatch(webphoneActions.tick()), 1000);

    userAgent.start();
    return () => {
      window.clearInterval(timer);
      userAgent.stop();
    };
  }, [dispatch, isMounted]);

  const call = (target: string) => {
    if (!ua) return;
    dispatch(webphoneActions.setCallState("connecting"));
    dispatch(webphoneActions.setStatus("Calling…"));
    const session = ua.call(target, { mediaConstraints: { audio: true, video: false } });
    sessionRef.current = session;
  };
  const hangUp = () => {
    if (!sessionRef.current) return;
    sessionRef.current.terminate();
  };
  const setOutputVolume = (v: number) => {
    if (audioRef.current) audioRef.current.volume = Math.min(1, Math.max(0, v));
  };

  const resumeAudio = () => audioRef.current?.play() ?? Promise.resolve();

  const mute = () => {
    if (!sessionRef.current) return;
    sessionRef.current.mute();
  };

  const unmute = () => {
    if (!sessionRef.current) return;
    sessionRef.current.unmute();
  };

  const hold = () => {
    if (!sessionRef.current) return;
    sessionRef.current.hold();
  };
  const unhold = () => {
    if (!sessionRef.current) return;
    sessionRef.current.unhold();
  };

  // Don't render until mounted to prevent hydration issues
  if (!isMounted) {
    return <>{children}</>;
  }

  return (

    <WebPhoneContext.Provider value={{ ua, call, isRegistered, hangUp, mute, unmute, hold, unhold, setOutputVolume, resumeAudio }}>
      <audio ref={audioRef} autoPlay playsInline className="hidden" />
      {children}
    </WebPhoneContext.Provider>
  );
};


import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import heroBackgroundImage from "./assets/images/paket-b12365c4.webp";
import paketAImage from "./assets/images/ssbis.webp";
import paketBImage from "./assets/images/sstampakdpan.webp";
import paketCImage from "./assets/images/sstampakdalamkelas.webp";
import registrationSideImage from "./assets/images/pendaftaran.webp";
import accreditationProofImage from "./assets/images/sertifikat.webp";
import { loadUserToken } from "./authStorage";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const API_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS || 12000);
const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || "6281234567890";
const ADMIN_PATH = (import.meta.env.VITE_ADMIN_PATH || "/admin").trim() || "/admin";

const programs = [
  {
    code: "A",
    title: "Paket A (Setara SD)",
    duration: "Durasi fleksibel sesuai kebutuhan belajar",
    target: "Cocok untuk anak atau remaja yang belum menuntaskan jenjang SD.",
    benefit: "Dasar literasi, numerasi, dan karakter belajar yang kuat.",
    image: paketAImage
  },
  {
    code: "B",
    title: "Paket B (Setara SMP)",
    duration: "Program terstruktur dengan jadwal ramah pekerja",
    target:
      "Untuk peserta didik yang ingin melanjutkan pendidikan setara SMP.",
    benefit:
      "Kurikulum praktis, pendampingan aktif, dan jalur lanjut ke Paket C.",
    image: paketBImage
  },
  {
    code: "C",
    title: "Paket C (Setara SMA)",
    duration: "Kelas reguler dan bimbingan kesiapan masa depan",
    target: "Untuk siswa yang menargetkan kerja atau melanjutkan kuliah.",
    benefit: "Fokus kompetensi akademik dan kesiapan karier.",
    image: paketCImage
  }
];

const feeList = [
  { program: "Paket A", cost: "Rp.2.550.000/tahun" },
  { program: "Paket B", cost: "Rp.2.850.000/tahun" },
  { program: "Paket C", cost: "Rp.3.250.000/tahun" }
];

const educationOptions = [
  "SD/Sederajat",
  "SMP/Sederajat",
  "SMA/SMK/Sederajat",
  "Lainnya"
];

const academicYearOptions = ["2026/2027", "2027/2028"];

const NAV_SECTION_IDS = new Set([
  "home",
  "tentang",
  "program",
  "lokasi",
  "daftar",
  "pembayaran"
]);

function openWhatsApp() {
  const url = `https://wa.me/${WHATSAPP_NUMBER}`;
  const popup = window.open(url, "_blank", "noopener,noreferrer");
  if (!popup) {
    window.location.href = url;
  }
}

function LoadingSpinner({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`${className} animate-spin`}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2"
        opacity="0.25"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function App({ onNavigate, userSession, onUserLogout }) {
  const [selectedPackageCode, setSelectedPackageCode] = useState("");
  const [registrationStep, setRegistrationStep] = useState("form");
  const [activeSection, setActiveSection] = useState("home");
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    program: "",
    lastEducation: "",
    birthDate: "",
    address: "",
    supportingData: ""
  });
  const [submitState, setSubmitState] = useState({
    loading: false,
    type: "",
    message: ""
  });
  const [registrationReceipt, setRegistrationReceipt] = useState(null);
  const [isAccreditationOpen, setIsAccreditationOpen] = useState(false);
  const navRef = useRef(null);
  const fullNameInputRef = useRef(null);
  const sectionRatiosRef = useRef(new Map());
  const sectionFrameRef = useRef(null);
  const smoothScrollFrameRef = useRef(null);
  const isProgrammaticScrollRef = useRef(false);
  const programmaticTargetRef = useRef("");

  function handleNavMouseMove(event) {
    const navElement = navRef.current;
    if (!navElement) {
      return;
    }
    const bounds = navElement.getBoundingClientRect();
    navElement.style.setProperty("--cursor-x", `${event.clientX - bounds.left}px`);
    navElement.dataset.active = "true";
  }

  function handleNavMouseLeave() {
    const navElement = navRef.current;
    if (!navElement) {
      return;
    }
    navElement.dataset.active = "false";
  }

  function cancelSmoothScroll() {
    if (smoothScrollFrameRef.current) {
      window.cancelAnimationFrame(smoothScrollFrameRef.current);
      smoothScrollFrameRef.current = null;
    }
    isProgrammaticScrollRef.current = false;
    programmaticTargetRef.current = "";
  }

  function smoothScrollToSection(sectionId) {
    const target = document.getElementById(sectionId);
    if (!target) {
      return;
    }

    const headerElement = document.querySelector("header");
    const headerHeight = headerElement
      ? headerElement.getBoundingClientRect().height
      : 0;
    const targetTop =
      window.scrollY + target.getBoundingClientRect().top - headerHeight - 10;
    const startTop = window.scrollY;
    const distance = targetTop - startTop;

    if (Math.abs(distance) < 2) {
      window.scrollTo({ top: targetTop, left: 0, behavior: "auto" });
      setActiveSection((prev) => (prev === sectionId ? prev : sectionId));
      if (window.history?.replaceState) {
        window.history.replaceState({}, "", `#${sectionId}`);
      }
      return;
    }

    cancelSmoothScroll();
    isProgrammaticScrollRef.current = true;
    programmaticTargetRef.current = sectionId;
    setActiveSection((prev) => (prev === sectionId ? prev : sectionId));

    const duration = Math.min(900, Math.max(520, Math.abs(distance) * 0.55));
    const startedAt = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased =
        progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      window.scrollTo({
        top: startTop + distance * eased,
        left: 0,
        behavior: "auto"
      });

      if (progress < 1) {
        smoothScrollFrameRef.current = window.requestAnimationFrame(step);
        return;
      }

      window.scrollTo({ top: targetTop, left: 0, behavior: "auto" });
      smoothScrollFrameRef.current = null;
      isProgrammaticScrollRef.current = false;
      programmaticTargetRef.current = "";
      setActiveSection((prev) => (prev === sectionId ? prev : sectionId));
      if (window.history?.replaceState) {
        window.history.replaceState({}, "", `#${sectionId}`);
      }
    };

    smoothScrollFrameRef.current = window.requestAnimationFrame(step);
  }

  function scrollToSection(event, sectionId) {
    event.preventDefault();
    smoothScrollToSection(sectionId);
  }

  function getNavLinkClass(sectionId) {
    return `nav-link ${activeSection === sectionId ? "is-active" : ""}`;
  }

  function closeMobileNav() {
    setIsMobileNavOpen(false);
  }

  function handleMobileSectionLink(event, sectionId) {
    scrollToSection(event, sectionId);
    closeMobileNav();
  }

  useEffect(() => {
    return () => {
      cancelSmoothScroll();
    };
  }, []);

  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll("[data-scroll-section]")
    );
    if (!sections.length) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        let hasChanges = false;
        entries.forEach((entry) => {
          const element = entry.target;
          if (entry.isIntersecting) {
            element.classList.add("is-visible");
          }

          if (element.id && NAV_SECTION_IDS.has(element.id)) {
            sectionRatiosRef.current.set(
              element.id,
              entry.isIntersecting ? entry.intersectionRatio : 0
            );
            hasChanges = true;
          }
        });

        if (!hasChanges) {
          return;
        }

        if (sectionFrameRef.current) {
          window.cancelAnimationFrame(sectionFrameRef.current);
        }

        sectionFrameRef.current = window.requestAnimationFrame(() => {
          if (isProgrammaticScrollRef.current) {
            const targetId = programmaticTargetRef.current;
            if (targetId) {
              setActiveSection((prev) => (prev === targetId ? prev : targetId));
            }
            return;
          }

          let bestId = "";
          let bestRatio = -1;

          sections.forEach((section) => {
            if (!NAV_SECTION_IDS.has(section.id)) {
              return;
            }
            const ratio = sectionRatiosRef.current.get(section.id) || 0;
            if (ratio > bestRatio) {
              bestRatio = ratio;
              bestId = section.id;
            }
          });

          if (!bestId || bestRatio <= 0) {
            const anchor = window.innerHeight * 0.32;
            const navSections = sections.filter((section) =>
              NAV_SECTION_IDS.has(section.id)
            );
            let nearestId = navSections[0]?.id || "home";
            let nearestDistance = Number.POSITIVE_INFINITY;
            navSections.forEach((section) => {
              const distance = Math.abs(section.getBoundingClientRect().top - anchor);
              if (distance < nearestDistance) {
                nearestDistance = distance;
                nearestId = section.id;
              }
            });
            bestId = nearestId;
          }

          setActiveSection((prev) => (prev === bestId ? prev : bestId));
        });
      },
      {
        threshold: [0.08, 0.22, 0.4, 0.6],
        rootMargin: "-10% 0px -42% 0px"
      }
    );

    sections.forEach((section) => {
      if (section.id && NAV_SECTION_IDS.has(section.id)) {
        sectionRatiosRef.current.set(section.id, 0);
      }
    });

    sections.forEach((section) => observer.observe(section));
    return () => {
      if (sectionFrameRef.current) {
        window.cancelAnimationFrame(sectionFrameRef.current);
      }
      sectionRatiosRef.current.clear();
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const stopOnUserScroll = () => {
      if (isProgrammaticScrollRef.current) {
        cancelSmoothScroll();
      }
    };

    const stopOnUserKey = (event) => {
      const key = String(event.key || "").toLowerCase();
      if (
        key === "arrowup" ||
        key === "arrowdown" ||
        key === "pageup" ||
        key === "pagedown" ||
        key === "home" ||
        key === "end" ||
        key === " "
      ) {
        stopOnUserScroll();
      }
    };

    window.addEventListener("wheel", stopOnUserScroll, { passive: true });
    window.addEventListener("touchmove", stopOnUserScroll, { passive: true });
    window.addEventListener("keydown", stopOnUserKey);

    return () => {
      window.removeEventListener("wheel", stopOnUserScroll);
      window.removeEventListener("touchmove", stopOnUserScroll);
      window.removeEventListener("keydown", stopOnUserKey);
    };
  }, []);

  useEffect(() => {
    if (!isMobileNavOpen) {
      return undefined;
    }

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        closeMobileNav();
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        closeMobileNav();
      }
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isMobileNavOpen]);

  function openAccreditationModal() {
    setIsAccreditationOpen(true);
  }

  function closeAccreditationModal() {
    setIsAccreditationOpen(false);
  }

  useEffect(() => {
    if (!isAccreditationOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeAccreditationModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isAccreditationOpen]);

  useEffect(() => {
    if (!isAccreditationOpen) {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = Math.max(
      0,
      window.innerWidth - document.documentElement.clientWidth
    );

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [isAccreditationOpen]);

  useEffect(() => {
    if (!userSession) {
      return;
    }
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || userSession.fullName || "",
      email: prev.email || userSession.email || "",
      phone: prev.phone || userSession.phone || ""
    }));
  }, [userSession]);

  function getPackageCost(programCode) {
    const item = feeList.find((entry) => entry.program === `Paket ${programCode}`);
    return item?.cost || "-";
  }

  function handleSelectPackage(programCode) {
    if (!userSession) {
      if (onNavigate) {
        onNavigate("/login");
      }
      return;
    }

    setSelectedPackageCode(programCode);
    setForm((prev) => ({
      ...prev,
      program: programCode
    }));
    setRegistrationStep("form");
    setSubmitState({
      loading: false,
      type: "",
      message: ""
    });
    const registrationSection = document.getElementById("daftar");
    if (registrationSection) {
      smoothScrollToSection("daftar");
    }
  }

  function sanitizeFormValues(values) {
    return {
      fullName: String(values.fullName || "").trim(),
      email: String(values.email || "").trim(),
      phone: String(values.phone || "").trim(),
      program: String(values.program || "").trim(),
      lastEducation: String(values.lastEducation || "").trim(),
      birthDate: String(values.birthDate || "").trim(),
      address: String(values.address || "").trim(),
      supportingData: String(values.supportingData || "").trim()
    };
  }

  function validateRegistrationForm(values) {
    if (!userSession) {
      return "Silakan login terlebih dahulu.";
    }
    if (!values.program || !selectedPackageCode) {
      return "Pilih paket layanan terlebih dahulu.";
    }
    if (!values.fullName || !values.email || !values.phone) {
      return "Lengkapi nama, email, dan nomor telp.";
    }
    if (!values.lastEducation || !values.birthDate || !values.supportingData || !values.address) {
      return "Lengkapi pendidikan terakhir, tanggal lahir, tahun ajaran, dan alamat.";
    }
    return "";
  }

  function handleReview(event) {
    event.preventDefault();
    const sanitizedValues = sanitizeFormValues(form);
    const validationMessage = validateRegistrationForm(sanitizedValues);
    if (validationMessage) {
      setSubmitState({
        loading: false,
        type: "error",
        message: validationMessage
      });
      return;
    }

    setSubmitState({
      loading: false,
      type: "",
      message: ""
    });
    setRegistrationReceipt(null);
    setRegistrationStep("review");
  }

  function focusRegistrationFormField() {
    window.requestAnimationFrame(() => {
      if (fullNameInputRef.current) {
        fullNameInputRef.current.focus();
      }
    });
  }

  function handleBackToRegistrationForm() {
    setRegistrationStep("form");
    setRegistrationReceipt(null);
    setSubmitState({
      loading: false,
      type: "",
      message: ""
    });
    focusRegistrationFormField();
  }

  function formatProgram(programCode) {
    const normalizedProgram = String(programCode || "").toUpperCase();
    if (normalizedProgram === "A" || normalizedProgram === "B" || normalizedProgram === "C") {
      return `Paket ${normalizedProgram}`;
    }
    return programCode || "-";
  }

  function formatSubmittedAt(dateValue) {
    const date = new Date(dateValue);
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(date);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitState.loading) {
      return;
    }
    setRegistrationReceipt(null);

    const sanitizedForm = sanitizeFormValues(form);
    const validationMessage = validateRegistrationForm(sanitizedForm);
    if (validationMessage) {
      setSubmitState({
        loading: false,
        type: "error",
        message: validationMessage
      });
      return;
    }

    setSubmitState({
      loading: true,
      type: "",
      message: ""
    });

    try {
      const userToken = loadUserToken();
      if (!userToken) {
        throw new Error("Sesi login berakhir. Silakan login ulang.");
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => {
        controller.abort();
      }, API_TIMEOUT_MS);

      const response = await fetch(`${API_BASE_URL}/registrations`, {
        method: "POST",
        body: JSON.stringify({
          ...sanitizedForm,
          accountEmail: userSession?.email || ""
        }),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userToken}`
        },
        signal: controller.signal
      }).finally(() => {
        window.clearTimeout(timeoutId);
      });

      let result = {};
      try {
        result = await response.json();
      } catch (_error) {
        result = {};
      }

      if (!response.ok || !result.success) {
        if (response.status === 400) {
          throw new Error(
            result?.message ||
              "Lengkapi nama, email, nomor telp, dan pilihan paket."
          );
        }
        if (response.status === 401) {
          throw new Error("Sesi login berakhir. Silakan login ulang.");
        }
        throw new Error(
          result?.message || "Pendaftaran belum berhasil. Silakan coba lagi."
        );
      }

      setSubmitState({
        loading: false,
        type: "success",
        message: "Pendaftaran berhasil dikirim."
      });
      setRegistrationReceipt({
        ticketNumber: result?.data?.ticketNumber || "-",
        fullName: sanitizedForm.fullName,
        email: sanitizedForm.email,
        phone: sanitizedForm.phone,
        program: formatProgram(sanitizedForm.program),
        lastEducation: sanitizedForm.lastEducation,
        birthDate: sanitizedForm.birthDate,
        address: sanitizedForm.address,
        supportingData: sanitizedForm.supportingData || "-",
        submittedAt: formatSubmittedAt(new Date())
      });
      setRegistrationStep("review");
    } catch (error) {
      const isTimeoutError =
        error?.name === "AbortError" ||
        String(error?.message || "")
          .toLowerCase()
          .includes("aborted");
      const isSessionExpired = String(error?.message || "")
        .toLowerCase()
        .includes("sesi login berakhir");
      if (isSessionExpired) {
        if (onUserLogout) {
          onUserLogout();
        }
        if (onNavigate) {
          onNavigate("/login");
        }
      }
      setRegistrationReceipt(null);
      setSubmitState({
        loading: false,
        type: "error",
        message: isTimeoutError
          ? "Koneksi sedang lambat. Coba kirim lagi."
          : error.message || "Pendaftaran belum berhasil. Silakan coba lagi."
      });
    }
  }

  const selectedProgramMeta = programs.find(
    (item) => item.code === selectedPackageCode
  );
  const selectedPackageCost = selectedPackageCode
    ? getPackageCost(selectedPackageCode)
    : "-";

  function handleMobilePrimaryAction() {
    closeMobileNav();
    if (!userSession) {
      if (onNavigate) {
        onNavigate("/login");
      }
      return;
    }

    if (selectedPackageCode) {
      smoothScrollToSection("daftar");
      return;
    }

    smoothScrollToSection("program");
  }

  function renderProgramCard(program, options = {}) {
    const { extraClassName = "", compact = false } = options;
    return (
      <article
        key={program.code}
        className={`hover-rise premium-program-card mobile-program-card overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-card ${extraClassName}`}
      >
        <div className="program-card-media relative h-44 w-full">
          <img
            src={program.image}
            alt={program.title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-sky-900/25" />
        </div>
        <div className="p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-sky-500">
            Paket {program.code}
          </p>
          <h3 className={`mt-3 font-heading font-bold text-slate-900 ${compact ? "text-lg" : "text-xl"}`}>
            {program.title}
          </h3>
          <p className="mt-3 text-sm text-slate-600">{program.target}</p>
          {!compact ? (
            <>
              <p className="mt-2 text-sm text-slate-600">{program.duration}</p>
              <p className="mt-2 text-sm text-slate-700">{program.benefit}</p>
            </>
          ) : null}
          <p className="mt-3 text-sm font-bold text-sky-700">
            Biaya: {getPackageCost(program.code)}
          </p>
          <div className={`mt-5 flex gap-2 ${compact ? "flex-row" : "flex-col sm:flex-row"}`}>
            <button
              type="button"
              onClick={openWhatsApp}
              className={`hover-rise rounded-xl border border-sky-200 px-4 py-2 text-sm font-semibold text-sky-700 hover:bg-sky-50 ${compact ? "flex-1" : "w-full sm:w-auto"}`}
            >
              {compact ? "Tanya" : "Tanya via WhatsApp"}
            </button>
            <button
              type="button"
              onClick={() => handleSelectPackage(program.code)}
              className={`hover-rise rounded-xl px-4 py-2 text-sm font-semibold text-white ${
                compact ? "flex-1" : "w-full sm:w-auto"
              } ${
                selectedPackageCode === program.code
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-sky-600 hover:bg-sky-700"
              }`}
            >
              {selectedPackageCode === program.code
                ? "Paket Terpilih"
                : userSession
                ? compact
                  ? "Pilih"
                  : "Pilih Paket"
                : compact
                ? "Login"
                : "Login untuk Pilih"}
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="min-h-screen premium-homepage pb-36 md:pb-0">
      <header className="app-header sticky top-0 z-40 border-b border-sky-100 bg-white/90 backdrop-blur">
        <div className="section-shell grid grid-cols-[auto_1fr_auto] items-center gap-3 py-4">
          <a
            href="#home"
            onClick={(event) => {
              scrollToSection(event, "home");
              closeMobileNav();
            }}
            className="font-heading text-base font-bold text-sky-900"
          >
            PEKABM
          </a>
          <div className="hidden justify-center md:flex">
            <nav
              ref={navRef}
              data-active="false"
              className="nav-hover-wrap items-center gap-1.5 text-sm font-semibold text-slate-600"
              onMouseMove={handleNavMouseMove}
              onMouseLeave={handleNavMouseLeave}
            >
              <span aria-hidden="true" className="nav-cursor-glow" />
              <a
                href="#home"
                onClick={(event) => scrollToSection(event, "home")}
                className={getNavLinkClass("home")}
              >
                Home
              </a>
              <a
                href="#tentang"
                onClick={(event) => scrollToSection(event, "tentang")}
                className={getNavLinkClass("tentang")}
              >
                Tentang
              </a>
              <a
                href="#program"
                onClick={(event) => scrollToSection(event, "program")}
                className={getNavLinkClass("program")}
              >
                Program
              </a>
              <a
                href="#lokasi"
                onClick={(event) => scrollToSection(event, "lokasi")}
                className={getNavLinkClass("lokasi")}
              >
                Lokasi
              </a>
              <a
                href="#daftar"
                onClick={(event) => scrollToSection(event, "daftar")}
                className={getNavLinkClass("daftar")}
              >
                Pendaftaran
              </a>
              <a
                href="#pembayaran"
                onClick={(event) => scrollToSection(event, "pembayaran")}
                className={getNavLinkClass("pembayaran")}
              >
                Informasi Pembayaran
              </a>
            </nav>
          </div>

          <div className="flex items-center justify-end gap-2">
            {userSession ? (
              <>
                <button
                  type="button"
                  onClick={onUserLogout}
                  className="inline-flex rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 md:hidden"
                >
                  Logout
                </button>
                <div className="hidden items-center gap-2 md:flex">
                  <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                    {userSession.fullName || userSession.email}
                  </span>
                  <button
                    type="button"
                    onClick={onUserLogout}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate("/login")}
                  className="rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-700 sm:px-4 sm:text-sm"
                >
                  <span className="sm:hidden">Masuk</span>
                  <span className="hidden sm:inline">Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate(ADMIN_PATH)}
                  title="Login Admin"
                  aria-label="Login Admin"
                  className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-200 hover:text-sky-700 sm:inline-flex sm:h-10 sm:w-10"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-[18px] w-[18px]"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 3.5L18.4 6.2V11.3C18.4 15.5 15.7 19.2 12 20C8.3 19.2 5.6 15.5 5.6 11.3V6.2L12 3.5Z"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M10.4 11.6V10.8C10.4 9.92 11.12 9.2 12 9.2C12.88 9.2 13.6 9.92 13.6 10.8V11.6"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                    <rect
                      x="9.5"
                      y="11.6"
                      width="5"
                      height="4"
                      rx="0.9"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                  </svg>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setIsMobileNavOpen((prev) => !prev)}
              aria-label={isMobileNavOpen ? "Tutup menu" : "Buka menu"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-sky-200 hover:text-sky-700 md:hidden sm:h-10 sm:w-10"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                {isMobileNavOpen ? (
                  <path
                    d="M6 6L18 18M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                ) : (
                  <>
                    <path d="M4.5 7H19.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                    <path d="M4.5 12H19.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                    <path d="M4.5 17H19.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
        <div
          className={`mobile-nav-panel border-t border-sky-100 bg-white/95 md:hidden ${
            isMobileNavOpen ? "is-open" : ""
          }`}
        >
          <nav className="section-shell mobile-nav-inner py-2">
            <a
              href="#home"
              onClick={(event) => handleMobileSectionLink(event, "home")}
              className={getNavLinkClass("home")}
            >
              Home
            </a>
            <a
              href="#tentang"
              onClick={(event) => handleMobileSectionLink(event, "tentang")}
              className={getNavLinkClass("tentang")}
            >
              Tentang
            </a>
            <a
              href="#program"
              onClick={(event) => handleMobileSectionLink(event, "program")}
              className={getNavLinkClass("program")}
            >
              Program
            </a>
            <a
              href="#lokasi"
              onClick={(event) => handleMobileSectionLink(event, "lokasi")}
              className={getNavLinkClass("lokasi")}
            >
              Lokasi
            </a>
            <a
              href="#daftar"
              onClick={(event) => handleMobileSectionLink(event, "daftar")}
              className={getNavLinkClass("daftar")}
            >
              Pendaftaran
            </a>
            <a
              href="#pembayaran"
              onClick={(event) => handleMobileSectionLink(event, "pembayaran")}
              className={getNavLinkClass("pembayaran")}
            >
              Pembayaran
            </a>
          </nav>
          {!userSession ? (
            <div className="section-shell mobile-nav-actions pb-3">
              <button
                type="button"
                onClick={() => {
                  closeMobileNav();
                  onNavigate && onNavigate("/login");
                }}
                className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Login User
              </button>
              <button
                type="button"
                onClick={() => {
                  closeMobileNav();
                  onNavigate && onNavigate(ADMIN_PATH);
                }}
                className="rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-700"
              >
                Login Admin
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <main>
        <section
          id="home"
          data-scroll-section
          className="scroll-reveal-section scroll-reveal-initial hero-premium relative overflow-hidden text-white"
          style={{
            backgroundImage: `linear-gradient(rgba(3, 105, 161, 0.78), rgba(7, 89, 133, 0.84)), url(${heroBackgroundImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center"
          }}
        >
          <div className="absolute inset-0 bg-sky-900/30" />
          <div className="absolute -left-20 top-16 h-52 w-52 rounded-full bg-sky-300/20 blur-2xl" />
          <div className="absolute -right-14 bottom-14 h-64 w-64 rounded-full bg-sky-300/20 blur-2xl" />
          <div className="section-shell section-space relative grid items-center gap-12 lg:grid-cols-2">
            <div className="hero-copy">
              <p className="mb-4 inline-flex rounded-full bg-white/15 px-4 py-1 text-xs font-semibold uppercase tracking-wider text-sky-100">
                Pendidikan Non-Formal Terakreditasi A
              </p>
              <h1 className="hero-title font-heading text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
                PKBM Ristek Nusantara Jaya
                <span className="block text-sky-200">Cabang Pekayon</span>
              </h1>
              <p className="mt-5 max-w-xl text-base text-sky-100 sm:text-lg">
                Tempat belajar nyaman, legal, dan terarah untuk Paket A, Paket
                B, dan Paket C. Daftar mudah, konsultasi cepat, dan siap bantu
                Anda sampai resmi jadi siswa.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                {userSession ? (
                  <button
                    type="button"
                    onClick={() => smoothScrollToSection("program")}
                    className="hover-rise w-full rounded-xl bg-white px-6 py-3 font-semibold text-sky-800 shadow-card transition hover:bg-slate-100 sm:w-auto"
                  >
                    Lihat & Pilih Paket
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate("/login")}
                    className="hover-rise w-full rounded-xl bg-white px-6 py-3 font-semibold text-sky-800 shadow-card transition hover:bg-slate-100 sm:w-auto"
                  >
                    Login untuk Mulai
                  </button>
                )}
              </div>
            </div>

            <div className="hero-highlights grid gap-4 sm:grid-cols-2">
              <div className="hero-info-card rounded-2xl bg-white/10 p-5 backdrop-blur">
                <h3 className="font-heading text-lg font-bold">Paket A, B, C</h3>
                <p className="mt-2 text-sm text-sky-100">
                  Program setara SD, SMP, dan SMA dengan pendampingan aktif.
                </p>
              </div>
              <div className="hero-info-card rounded-2xl bg-white/10 p-5 backdrop-blur">
                <h3 className="font-heading text-lg font-bold">Lokasi Pekayon</h3>
                <p className="mt-2 text-sm text-sky-100">
                  Akses mudah, bisa datang langsung atau janji via WhatsApp.
                </p>
              </div>
              <div className="hero-info-card hero-info-card--wide rounded-2xl bg-white/10 p-5 backdrop-blur sm:col-span-2">
                <h3 className="font-heading text-lg font-bold">Akreditasi A</h3>
                <p className="mt-2 text-sm text-sky-100">
                  Kredibel, resmi, dan didukung sistem pembelajaran yang jelas.
                </p>
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    openAccreditationModal();
                  }}
                  className="hover-rise mt-3 inline-flex rounded-lg border border-white/50 bg-white/15 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
                >
                  Lihat Bukti Akreditasi
                </button>
              </div>
            </div>
          </div>
        </section>

        <section id="tentang" data-scroll-section className="scroll-reveal-section section-space section-surface-base">
          <div className="section-shell grid gap-10 lg:grid-cols-2">
            <div className="section-copy">
              <p className="text-sm font-bold uppercase tracking-wider text-sky-600">
                Tentang PKBM
              </p>
              <h2 className="section-title mt-3 font-heading text-3xl font-bold text-slate-900">
                Kredibel, Ramah, dan Terbukti Membantu Banyak Siswa
              </h2>
              <p className="mt-5 text-slate-600">
                PKBM Ristek Nusantara Jaya merupakan lembaga pendidikan
                non-formal terakreditasi A dengan pusat di Jakarta Pusat dan
                beberapa cabang, termasuk Cabang Pekayon. Kami hadir untuk
                membantu masyarakat memperoleh pendidikan setara secara mudah
                dan terarah.
              </p>
            </div>
            <div className="premium-surface-card rounded-3xl border border-sky-100 bg-sky-50 p-7">
              <h3 className="font-heading text-xl font-bold text-slate-900">
                Visi & Misi
              </h3>
              <p className="mt-3 text-slate-600">
                Menjadi pusat pendidikan kesetaraan yang inklusif, berkualitas,
                dan relevan untuk masa depan peserta didik.
              </p>
              <ul className="mt-5 space-y-3 text-slate-700">
                <li>- Menyediakan layanan belajar yang fleksibel.</li>
                <li>- Mendorong kelulusan dan kesiapan lanjut belajar/kerja.</li>
                <li>- Menjaga layanan pendidikan yang ramah dan profesional.</li>
              </ul>
            </div>
          </div>
        </section>

        <section id="program" data-scroll-section className="scroll-reveal-section section-space section-surface-alt">
          <div className="section-shell">
            <div className="section-intro max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-wider text-sky-600">
                Program Pendidikan
              </p>
              <h2 className="section-title mt-3 font-heading text-3xl font-bold text-slate-900">
                Pilih Program Sesuai Kebutuhan Anda
              </h2>
              <p className="mt-3 text-slate-600">
                Lihat detail paket, harga, dan fasilitas terlebih dahulu. Pilih
                salah satu paket sebagai langkah wajib sebelum mengisi data diri.
              </p>
            </div>
            <div className="mt-7 md:hidden">
              <div className="mobile-program-grid space-y-3">
                {programs.map((program) =>
                  renderProgramCard(program, {
                    compact: true
                  })
                )}
              </div>
            </div>
            <div className="mt-10 hidden gap-6 md:grid md:grid-cols-3">
              {programs.map((program) => renderProgramCard(program))}
            </div>
          </div>
        </section>

        <section id="lokasi" data-scroll-section className="scroll-reveal-section section-space section-surface-base">
          <div className="section-shell grid gap-8 lg:grid-cols-2">
            <div className="section-copy">
              <p className="text-sm font-bold uppercase tracking-wider text-sky-600">
                Lokasi & Jadwal
              </p>
              <h2 className="section-title mt-3 font-heading text-3xl font-bold text-slate-900">
                Cabang Pekayon
              </h2>
              <p className="mt-5 text-slate-600">
                Alamat: Jl. Raya Pekayon No. 88, Pekayon Jaya, Bekasi Selatan,
                Kota Bekasi, Jawa Barat.
              </p>
              <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50 p-5 text-slate-700">
                <p className="font-semibold text-slate-900">Jam Operasional</p>
                <p className="mt-2">Senin - Jumat: 08.00 - 17.00</p>
                <p>Sabtu: 09.00 - 14.00</p>
                <p className="mt-3 text-sm text-slate-600">
                  Bisa langsung datang atau buat janji lewat WhatsApp.
                </p>
              </div>
            </div>
            <div className="premium-map-frame overflow-hidden rounded-3xl border border-sky-100 shadow-card">
              <iframe
                title="Lokasi PKBM Pekayon"
                src="https://www.google.com/maps?q=Pekayon+Jaya+Bekasi&output=embed"
                className="h-full min-h-[260px] w-full sm:min-h-80"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </section>

        <section id="konsultasi" data-scroll-section className="scroll-reveal-section section-space consultation-band bg-sky-900 text-white">
          <div className="section-shell">
            <p className="text-sm font-bold uppercase tracking-wider text-sky-200">
              Kontak Cepat
            </p>
            <h2 className="section-title mt-3 font-heading text-3xl font-bold">
              Konsultasi via WhatsApp
            </h2>
            <p className="mt-4 max-w-2xl text-sky-100">
              Tidak perlu bingung pilih program. Tim admin siap bantu jawab
              pertanyaan Anda dengan cepat dan ramah.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={openWhatsApp}
                className="hover-rise w-full rounded-xl bg-white px-5 py-3 font-semibold text-sky-900 hover:bg-slate-100 sm:w-auto"
              >
                Konsultasi Dulu
              </button>
            </div>
            <p className="mt-4 text-sm text-sky-100">
              Nomor Admin: +{WHATSAPP_NUMBER}
            </p>
          </div>
        </section>

        <section
          id="daftar"
          data-scroll-section
          className="scroll-reveal-section section-space section-space-merge-after section-surface-alt"
        >
          <div className="section-shell">
            <div className="section-intro max-w-3xl">
              <p className="text-sm font-bold uppercase tracking-wider text-sky-600">
                Pendaftaran Online
              </p>
              <h2 className="section-title mt-3 font-heading text-3xl font-bold text-slate-900">
                Alur Pendaftaran Mudah dan Jelas
              </h2>
              <p className="mt-4 text-slate-600">
                Alur wajib: login - pilih paket - isi data diri - review -
                kirim pendaftaran.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-700">
                  1. Login
                </span>
                <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-700">
                  2. Pilih Paket
                </span>
                <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-700">
                  3. Isi Data Diri
                </span>
                <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-700">
                  4. Review & Kirim
                </span>
              </div>
            </div>

            {!userSession ? (
              <div className="premium-state-card mx-auto mt-8 max-w-4xl rounded-3xl border border-sky-100 bg-sky-50 p-7 text-center shadow-card">
                <h3 className="font-heading text-2xl font-bold text-slate-900">
                  Login Dulu untuk Melanjutkan Pendaftaran
                </h3>
                <p className="mt-3 text-slate-600">
                  Anda perlu login atau membuat akun sebelum memilih paket dan
                  mengisi data diri.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate("/login")}
                  className="mt-5 w-full rounded-xl bg-sky-600 px-6 py-3 font-semibold text-white transition hover:bg-sky-700 sm:w-auto"
                >
                  Login / Register
                </button>
              </div>
            ) : !selectedPackageCode ? (
              <div className="premium-state-card mx-auto mt-8 max-w-4xl rounded-3xl border border-sky-100 bg-sky-50 p-7 text-center shadow-card">
                <h3 className="font-heading text-2xl font-bold text-slate-900">
                  Pilih Paket Terlebih Dahulu
                </h3>
                <p className="mt-3 text-slate-600">
                  Sebelum isi data diri, silakan pilih salah satu paket layanan
                  di bagian Program Pendidikan.
                </p>
                <button
                  type="button"
                  onClick={() => smoothScrollToSection("program")}
                  className="mt-5 inline-flex w-full justify-center rounded-xl bg-sky-600 px-6 py-3 font-semibold text-white transition hover:bg-sky-700 sm:w-auto"
                >
                  Lihat & Pilih Paket
                </button>
              </div>
            ) : (
              <div className="premium-enrollment-shell mx-auto mt-8 max-w-5xl overflow-hidden rounded-[24px] border border-sky-100 bg-white shadow-card">
                <div className="grid lg:grid-cols-[0.98fr_1.02fr]">
                  <div className="premium-enrollment-aside relative overflow-hidden bg-gradient-to-br from-sky-700 via-sky-600 to-sky-500 p-5 sm:p-6">
                    <div className="absolute -left-8 -top-8 h-24 w-24 rounded-br-[48px] bg-sky-100/80" />
                    <div className="absolute -right-8 bottom-12 h-24 w-24 rounded-tl-[48px] bg-sky-100/80" />
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-sky-100">
                      Paket Terpilih
                    </p>
                    <h3 className="mt-2.5 font-heading text-[1.7rem] font-bold text-white">
                      {selectedProgramMeta?.title || formatProgram(selectedPackageCode)}
                    </h3>
                    <p className="mt-2 text-sm text-sky-100">
                      Biaya: {selectedPackageCost}
                    </p>
                    <p className="mt-3 text-sm text-sky-100">
                      {selectedProgramMeta?.benefit || "-"}
                    </p>
                    <div className="premium-registration-photo relative mt-4 hidden overflow-hidden rounded-2xl border border-white/25 bg-white/10 sm:block">
                      <img
                        src={registrationSideImage}
                        alt="Ilustrasi pendaftaran PKBM"
                        className="h-52 w-full object-cover sm:h-64"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-sky-900/20" />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPackageCode("");
                        setRegistrationStep("form");
                        setForm((prev) => ({ ...prev, program: "" }));
                        smoothScrollToSection("program");
                      }}
                      className="mt-5 w-full rounded-xl border border-white/50 bg-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/25 sm:w-auto"
                    >
                      Ganti Paket
                    </button>
                  </div>

                  <div className="premium-enrollment-form bg-sky-50 p-4 sm:p-5">
                    <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span
                        className={`rounded-full px-3 py-1 ${
                          registrationStep === "form"
                            ? "bg-sky-600 text-white"
                            : "bg-sky-100 text-sky-700"
                        }`}
                      >
                        Step 1: Isi Data
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 ${
                          registrationStep === "review"
                            ? "bg-sky-600 text-white"
                            : "bg-sky-100 text-sky-700"
                        }`}
                      >
                        Step 2: Review
                      </span>
                    </div>

                    {registrationStep === "form" ? (
                      <form onSubmit={handleReview}>
                        <div className="space-y-3">
                          <div>
                            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                              Nama Lengkap
                            </label>
                            <input
                              ref={fullNameInputRef}
                              type="text"
                              name="fullName"
                              required
                              value={form.fullName}
                              onChange={(event) =>
                                setForm((prev) => ({ ...prev, fullName: event.target.value }))
                              }
                              className="w-full rounded-xl border border-sky-200 bg-white px-3.5 py-2.5 text-slate-800 outline-none ring-sky-300 focus:ring"
                              placeholder="Masukkan nama lengkap"
                            />
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                                Email
                              </label>
                              <input
                                type="email"
                                required
                                value={form.email}
                                onChange={(event) =>
                                  setForm((prev) => ({ ...prev, email: event.target.value }))
                                }
                                className="w-full rounded-xl border border-sky-200 bg-white px-3.5 py-2.5 text-slate-800 outline-none ring-sky-300 focus:ring"
                                placeholder="nama@email.com"
                              />
                            </div>
                            <div>
                              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                                Nomor Kontak
                              </label>
                              <input
                                type="tel"
                                required
                                value={form.phone}
                                onChange={(event) =>
                                  setForm((prev) => ({ ...prev, phone: event.target.value }))
                                }
                                className="w-full rounded-xl border border-sky-200 bg-white px-3.5 py-2.5 text-slate-800 outline-none ring-sky-300 focus:ring"
                                placeholder="08xxxxxxxxxx"
                              />
                            </div>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                                Pendidikan Terakhir
                              </label>
                              <select
                                required
                                value={form.lastEducation}
                                onChange={(event) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    lastEducation: event.target.value
                                  }))
                                }
                                className="w-full rounded-xl border border-sky-200 bg-white px-3.5 py-2.5 text-slate-800 outline-none ring-sky-300 focus:ring"
                              >
                                <option value="">Pilih pendidikan terakhir</option>
                                {educationOptions.map((item) => (
                                  <option key={item} value={item}>
                                    {item}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                                Tanggal Lahir
                              </label>
                              <input
                                type="date"
                                required
                                value={form.birthDate}
                                onChange={(event) =>
                                  setForm((prev) => ({ ...prev, birthDate: event.target.value }))
                                }
                                className="w-full rounded-xl border border-sky-200 bg-white px-3.5 py-2.5 text-slate-800 outline-none ring-sky-300 focus:ring"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                              Tahun Ajaran
                            </label>
                            <select
                              required
                              value={form.supportingData}
                              onChange={(event) =>
                                setForm((prev) => ({
                                  ...prev,
                                  supportingData: event.target.value
                                }))
                              }
                              className="w-full rounded-xl border border-sky-200 bg-white px-3.5 py-2.5 text-slate-800 outline-none ring-sky-300 focus:ring"
                            >
                              <option value="">Pilih tahun ajaran</option>
                              {academicYearOptions.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                              Alamat
                            </label>
                            <textarea
                              rows={3}
                              required
                              value={form.address}
                              onChange={(event) =>
                                setForm((prev) => ({ ...prev, address: event.target.value }))
                              }
                              className="w-full rounded-xl border border-sky-200 bg-white px-3.5 py-2.5 text-slate-800 outline-none ring-sky-300 focus:ring"
                              placeholder="Alamat lengkap domisili"
                            />
                          </div>
                        </div>

                        {submitState.message ? (
                          <p
                            className={`mt-3 rounded-xl px-3 py-2 text-sm ${
                              submitState.type === "success"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {submitState.message}
                          </p>
                        ) : null}

                        {submitState.loading ? (
                          <p className="mt-3 inline-flex items-center gap-2 rounded-xl bg-sky-100 px-3 py-2 text-sm text-sky-700">
                            <LoadingSpinner />
                            Sedang mengirim pendaftaran, mohon tunggu...
                          </p>
                        ) : null}

                        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                          <button
                            type="submit"
                            className="hover-rise w-full rounded-xl bg-sky-600 px-5 py-2.5 font-semibold text-white transition hover:bg-sky-700 sm:w-auto"
                          >
                            Lanjut ke Review
                          </button>
                        </div>
                      </form>
                    ) : submitState.type === "success" && registrationReceipt ? (
                      <div>
                        <h3 className="font-heading text-xl font-bold text-slate-900">
                          Pendaftaran Berhasil Dikirim
                        </h3>
                        <p className="mt-2 rounded-xl bg-emerald-100 px-3 py-2 text-sm text-emerald-700">
                          Data pendaftaran sudah masuk ke sistem admin.
                        </p>
                        <div className="mt-3 rounded-2xl bg-sky-900 p-4 text-sm text-slate-100">
                          <p>Halo {registrationReceipt.fullName},</p>
                          <p className="mt-2">
                            Terima kasih, pendaftaran Anda di PKBM Ristek Nusantara
                            Jaya Cabang Pekayon sudah kami terima dengan baik.
                          </p>
                          <p className="mt-2">
                            Tim admin akan meninjau data Anda dan menghubungi Anda
                            secepatnya untuk proses lanjutan.
                          </p>
                          <p className="mt-2 font-semibold">Ringkasan pendaftaran</p>
                          <p className="mt-1">
                            No. Tiket Pendaftaran: {registrationReceipt.ticketNumber}
                          </p>
                          <p>Nama: {registrationReceipt.fullName}</p>
                          <p>Email: {registrationReceipt.email}</p>
                          <p>Nomor Telp: {registrationReceipt.phone}</p>
                          <p>Program: {registrationReceipt.program}</p>
                          <p>Pendidikan Terakhir: {registrationReceipt.lastEducation}</p>
                          <p>Tanggal Lahir: {registrationReceipt.birthDate}</p>
                          <p>Tahun Ajaran: {registrationReceipt.supportingData}</p>
                          <p>Alamat: {registrationReceipt.address}</p>
                          <p>Waktu submit: {registrationReceipt.submittedAt}</p>
                        </div>

                        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.preventDefault();
                              handleBackToRegistrationForm();
                            }}
                            className="w-full rounded-xl border border-sky-200 bg-white px-5 py-2.5 font-semibold text-sky-700 transition hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                          >
                            Kembali ke Pendaftaran
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleSubmit}>
                        <h3 className="font-heading text-xl font-bold text-slate-900">
                          Review Data Pendaftaran
                        </h3>
                        <div className="premium-review-box mt-3 space-y-2 rounded-2xl border border-sky-100 bg-white p-4 text-sm text-slate-700">
                          <p>
                            <span className="font-semibold text-slate-900">Paket:</span>{" "}
                            {formatProgram(form.program)} ({selectedPackageCost})
                          </p>
                          <p>
                            <span className="font-semibold text-slate-900">Nama:</span>{" "}
                            {form.fullName}
                          </p>
                          <p>
                            <span className="font-semibold text-slate-900">Email:</span>{" "}
                            {form.email}
                          </p>
                          <p>
                            <span className="font-semibold text-slate-900">Nomor Kontak:</span>{" "}
                            {form.phone}
                          </p>
                          <p>
                            <span className="font-semibold text-slate-900">
                              Pendidikan Terakhir:
                            </span>{" "}
                            {form.lastEducation}
                          </p>
                          <p>
                            <span className="font-semibold text-slate-900">Tanggal Lahir:</span>{" "}
                            {form.birthDate}
                          </p>
                          <p>
                            <span className="font-semibold text-slate-900">
                              Tahun Ajaran:
                            </span>{" "}
                            {form.supportingData || "-"}
                          </p>
                          <p>
                            <span className="font-semibold text-slate-900">Alamat:</span>{" "}
                            {form.address}
                          </p>
                        </div>

                        {submitState.message ? (
                          <p
                            className={`mt-3 rounded-xl px-3 py-2 text-sm ${
                              submitState.type === "success"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {submitState.message}
                          </p>
                        ) : null}

                        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.preventDefault();
                              handleBackToRegistrationForm();
                            }}
                            disabled={submitState.loading}
                            className="w-full rounded-xl border border-sky-200 bg-white px-5 py-2.5 font-semibold text-sky-700 transition hover:bg-sky-50 sm:w-auto"
                          >
                            Kembali Edit
                          </button>
                          <button
                            type="submit"
                            disabled={submitState.loading}
                            className="hover-rise inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
                          >
                            {submitState.loading ? (
                              <>
                                <LoadingSpinner />
                                Mengirim...
                              </>
                            ) : (
                              "Kirim Pendaftaran"
                            )}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <section
          id="pembayaran"
          data-scroll-section
          className="scroll-reveal-section section-space section-space-merge-before premium-payment section-surface-base"
        >
          <div className="section-shell">
            <p className="text-sm font-bold uppercase tracking-wider text-sky-600">
              Informasi Pembayaran
            </p>
            <h2 className="section-title mt-3 font-heading text-3xl font-bold text-slate-900">
              Transparan dan Mudah
            </h2>
            <div className="mt-7 md:hidden">
              <div className="space-y-3">
                <div className="mobile-section-card premium-surface-card rounded-3xl border border-sky-100 bg-white p-6">
                  <h3 className="font-heading text-xl font-bold text-slate-900">
                    Estimasi Biaya per Paket
                  </h3>
                  <div className="mt-4 space-y-3">
                    {feeList.map((item) => (
                      <div
                        key={item.program}
                        className="flex flex-col gap-1.5 rounded-xl bg-slate-50 px-4 py-3"
                      >
                        <span className="font-semibold text-slate-700">{item.program}</span>
                        <span className="font-bold text-sky-700">{item.cost}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mobile-section-card premium-surface-card rounded-3xl border border-sky-100 bg-white p-6">
                  <h3 className="font-heading text-xl font-bold text-slate-900">
                    Metode & Alur
                  </h3>
                  <p className="mt-3 text-slate-600">
                    Transfer bank dan e-wallet sesuai arahan admin.
                  </p>
                  <div className="mt-4 space-y-2 text-slate-700">
                    <p>1. Login atau register akun pengguna.</p>
                    <p>2. Pilih Paket A, B, atau C.</p>
                    <p>3. Isi data lalu lanjut review.</p>
                    <p>4. Kirim pendaftaran setelah yakin.</p>
                    <p>5. Admin menghubungi Anda.</p>
                    <p>6. Bayar sesuai instruksi resmi admin.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="payment-grid mt-8 hidden gap-6 md:grid lg:grid-cols-2">
              <div className="premium-surface-card rounded-3xl border border-sky-100 bg-white p-6">
                <h3 className="font-heading text-xl font-bold text-slate-900">
                  Estimasi Biaya per Paket
                </h3>
                <div className="mt-4 space-y-3">
                  {feeList.map((item) => (
                    <div
                      key={item.program}
                      className="flex flex-col gap-1.5 rounded-xl bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="font-semibold text-slate-700">{item.program}</span>
                      <span className="font-bold text-sky-700">{item.cost}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-slate-700">
                  <p className="font-semibold text-slate-900">Catatan Pembayaran</p>
                  <p className="mt-1">
                    Pembayaran dapat dilakukan secara cicilan sesuai kebijakan
                    admin. Jadwal cicilan, nominal DP, dan tenggat pelunasan
                    akan diinformasikan saat proses konfirmasi pendaftaran.
                  </p>
                </div>
              </div>
              <div className="premium-surface-card rounded-3xl border border-sky-100 bg-white p-6">
                <h3 className="font-heading text-xl font-bold text-slate-900">
                  Metode & Alur
                </h3>
                <p className="mt-3 text-slate-600">
                  Metode pembayaran: transfer bank dan e-wallet (sesuai arahan admin).
                </p>
                <div className="mt-4 space-y-2 text-slate-700">
                  <p>1. Login atau register akun pengguna terlebih dahulu.</p>
                  <p>2. Pilih Paket A, B, atau C sesuai kebutuhan.</p>
                  <p>3. Isi data diri lengkap, lalu lanjutkan ke halaman review.</p>
                  <p>4. Kirim pendaftaran setelah data dipastikan benar.</p>
                  <p>5. Admin menerima data dan menghubungi Anda.</p>
                  <p>6. Lakukan pembayaran sesuai instruksi resmi dari admin.</p>
                  <p>7. Setelah valid, status Anda resmi terdaftar sebagai siswa.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="premium-footer bg-slate-900 py-6 text-center text-sm text-slate-300">
        <p>PKBM Ristek Nusantara Jaya - Cabang Pekayon</p>
      </footer>

      <div
        className={`mobile-quick-actions md:hidden ${
          isMobileNavOpen ? "is-muted" : ""
        }`}
      >
        <button
          type="button"
          onClick={handleMobilePrimaryAction}
          className="rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-md"
        >
          {!userSession
            ? "Login untuk Mulai"
            : selectedPackageCode
            ? "Lanjut Pendaftaran"
            : "Pilih Paket"}
        </button>
        <button
          type="button"
          onClick={openWhatsApp}
          className="rounded-xl border border-sky-200 bg-white px-4 py-3 text-sm font-semibold text-sky-700 shadow-sm"
        >
          WhatsApp Admin
        </button>
      </div>

      {isAccreditationOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              data-accreditation-modal="true"
              className="accreditation-portal-overlay fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/75 p-3 backdrop-blur-[1px] sm:p-6"
              onClick={closeAccreditationModal}
            >
              <div
                className="accreditation-portal-panel relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white p-4 pt-14 shadow-2xl sm:p-6 sm:pt-16"
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={closeAccreditationModal}
                  className="absolute left-3 top-3 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sky-700 sm:left-4 sm:top-4"
                >
                  Kembali ke Web
                </button>

                <h3 className="font-heading text-lg font-bold text-slate-900 sm:text-xl">
                  Bukti Akreditasi PKBM
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Berikut foto sertifikat akreditasi resmi.
                </p>
                <div className="mt-4 flex max-h-[70vh] items-center justify-center overflow-auto rounded-xl border border-sky-100 bg-slate-50 p-2">
                  <img
                    src={accreditationProofImage}
                    alt="Bukti akreditasi PKBM"
                    className="max-h-[66vh] w-auto max-w-full object-contain"
                  />
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  <a
                    href={accreditationProofImage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover-rise rounded-xl border border-sky-200 px-5 py-2.5 font-semibold text-sky-700 transition hover:bg-sky-50"
                  >
                    Buka Gambar Asli
                  </a>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}





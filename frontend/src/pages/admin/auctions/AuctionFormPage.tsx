import {
  type ChangeEvent,
  useEffect,
  useMemo,
  useRef,
} from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  Package,
  Wallet,
  CalendarDays,
  Clock3,
  Images,
  Upload,
  Star,
  Trash2,
  Info,
  Plus,
  Save,
  LoaderCircle,
  CircleAlert,
  ImageOff,
  Check,
} from "lucide-react";

import {
  resolveAuctionImageUrl,
} from "../../../api/auctionApi";

import {
  getApiErrorMessage,
} from "../../../api/getApiErrorMessage";

import AdminLayout from
  "../../../layouts/AdminLayout";

import useCreateAuctionMutation from
  "../../../hooks/mutations/useCreateAuctionMutation";

import useDeleteAuctionImageMutation from
  "../../../hooks/mutations/useDeleteAuctionImageMutation";

import useSetPrimaryAuctionImageMutation from
  "../../../hooks/mutations/useSetPrimaryAuctionImageMutation";

import useUpdateAuctionMutation from
  "../../../hooks/mutations/useUpdateAuctionMutation";

import useUploadAuctionImagesMutation from
  "../../../hooks/mutations/useUploadAuctionImagesMutation";

import useAuctionDetailsQuery from
  "../../../hooks/queries/useAuctionDetailsQuery";

import useAuctionImagesQuery from
  "../../../hooks/queries/useAuctionImagesQuery";

import {
  createAuctionFormSchema,
  type AuctionFormInput,
  type AuctionFormValues,
} from "../../../schemas/auctionFormSchema";

import type {
  AuctionFormRequest,
} from "../../../types/auction";

import {
  toLocalDateTimeInput,
} from "../../../utils/formats";

import useCurrentTime from
  "../../../hooks/useCurrentTime";

import "./AuctionFormPage.css";

const EMPTY_FORM: AuctionFormInput = {
  title: "",
  description: "",
  startingPrice: "",
  minimumBidIncrement: "",
  startTime: "",
  endTime: "",
};

function AuctionFormPage() {
  const navigate = useNavigate();
  const currentTime = useCurrentTime();
  const { auctionId } = useParams<{
    auctionId: string;
  }>();

  const editing = auctionId !== undefined;

  const initializedAuctionIdRef =
    useRef<string | null>(null);

  const fileInputRef =
    useRef<HTMLInputElement | null>(null);

  const formSchema = useMemo(
    () => createAuctionFormSchema(editing),
    [editing],
  );

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,

    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<
    AuctionFormInput,
    unknown,
    AuctionFormValues
  >({
    resolver: zodResolver(formSchema),

    defaultValues: EMPTY_FORM,

    mode: "onSubmit",
  });

  /* ========================================
     Queries and Mutations
     ======================================== */

  const auctionQuery =
    useAuctionDetailsQuery(
      editing ? auctionId : undefined,
    );

  const imagesQuery =
    useAuctionImagesQuery(
      editing ? auctionId : undefined,
    );

  const createMutation =
    useCreateAuctionMutation();

  const updateMutation =
    useUpdateAuctionMutation();

  const uploadMutation =
    useUploadAuctionImagesMutation();

  const setPrimaryMutation =
    useSetPrimaryAuctionImageMutation();

  const deleteImageMutation =
    useDeleteAuctionImageMutation();

  const auction = auctionQuery.data;

  const images = imagesQuery.data ?? [];

  /* ========================================
     Initialize Edit Form
     ======================================== */

  useEffect(() => {
    if (
      !editing ||
      !auctionId ||
      !auction
    ) {
      return;
    }

    if (
      initializedAuctionIdRef.current ===
      auctionId
    ) {
      return;
    }

    reset({
      title: auction.title,

      description: auction.description,

      startingPrice:
        auction.startingPrice.toString(),

      minimumBidIncrement:
        auction.minimumBidIncrement.toString(),

      startTime:
        toLocalDateTimeInput(
          auction.startTime,
        ),

      endTime:
        toLocalDateTimeInput(
          auction.endTime,
        ),
    });

    initializedAuctionIdRef.current =
      auctionId;
  }, [
    auction,
    auctionId,
    editing,
    reset,
  ]);

  /* ========================================
     Eligibility and Pending States
     ======================================== */

  
  const auctionIsEditable =
    !auction ||
    auction.status === "DRAFT" ||
    (
      auction.status === "SCHEDULED" &&
      new Date(
        auction.startTime,
      ).getTime() > currentTime
    );


  const saving =
    isSubmitting ||
    createMutation.isPending ||
    updateMutation.isPending;

  const imageActionPending =
    uploadMutation.isPending ||
    setPrimaryMutation.isPending ||
    deleteImageMutation.isPending;

  const busy =
    saving || imageActionPending;

  /* ========================================
     Error Messages
     ======================================== */

  const uploadError =
    uploadMutation.isError
      ? getApiErrorMessage(
          uploadMutation.error,
          "Unable to upload one or more images.",
        )
      : "";

  const setPrimaryError =
    setPrimaryMutation.isError
      ? getApiErrorMessage(
          setPrimaryMutation.error,
          "Unable to select the primary image.",
        )
      : "";

  const deleteImageError =
    deleteImageMutation.isError
      ? getApiErrorMessage(
          deleteImageMutation.error,
          "Unable to delete the image.",
        )
      : "";

  const saveError =
    createMutation.isError
      ? getApiErrorMessage(
          createMutation.error,
          "Unable to create the auction.",
        )
      : updateMutation.isError
        ? getApiErrorMessage(
            updateMutation.error,
            "Unable to update the auction.",
          )
        : "";

  const auctionLoadError =
    auctionQuery.isError
      ? getApiErrorMessage(
          auctionQuery.error,
          "Unable to load this auction.",
        )
      : "";

  const imageLoadError =
    imagesQuery.isError
      ? getApiErrorMessage(
          imagesQuery.error,
          "Unable to load auction images.",
        )
      : "";

  const displayedError =
    errors.root?.message ||
    auctionLoadError ||
    imageLoadError ||
    uploadError ||
    setPrimaryError ||
    deleteImageError ||
    saveError ||
    "";

  function clearMutationErrors() {
    createMutation.reset();
    updateMutation.reset();
    uploadMutation.reset();
    setPrimaryMutation.reset();
    deleteImageMutation.reset();
  }

  /* ========================================
     Upload Images
     ======================================== */

  async function handleImageSelection(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const selectedFiles = Array.from(
      event.target.files ?? [],
    );

    event.target.value = "";

    if (
      !auctionId ||
      selectedFiles.length === 0 ||
      busy
    ) {
      return;
    }

    if (
      images.length +
        selectedFiles.length >
      8
    ) {
      setError("root", {
        type: "manual",
        message:
          "An auction cannot contain more than 8 images.",
      });

      return;
    }

    clearErrors("root");
    clearMutationErrors();

    try {
      await uploadMutation.mutateAsync({
        auctionId,
        files: selectedFiles,
      });
    } catch {
      // Error is displayed through mutation state.
    }
  }

  /* ========================================
     Set Primary Image
     ======================================== */

  async function handleSetPrimary(
    imageId: string,
  ) {
    if (!auctionId || busy) {
      return;
    }

    clearErrors("root");
    clearMutationErrors();

    try {
      await setPrimaryMutation.mutateAsync({
        auctionId,
        imageId,
      });
    } catch {
      // Error is displayed through mutation state.
    }
  }

  /* ========================================
     Delete Image
     ======================================== */

  async function handleDeleteImage(
    imageId: string,
  ) {
    if (!auctionId || busy) {
      return;
    }

    const confirmed = window.confirm(
      "Delete this auction image?",
    );

    if (!confirmed) {
      return;
    }

    clearErrors("root");
    clearMutationErrors();

    try {
      await deleteImageMutation.mutateAsync({
        auctionId,
        imageId,
      });
    } catch {
      // Error is displayed through mutation state.
    }
  }

  /* ========================================
     Submit Auction Form
     ======================================== */

  const onSubmit = handleSubmit(
    async (values: AuctionFormValues) => {
      if (imageActionPending) {
        return;
      }

      clearErrors("root");
      clearMutationErrors();

      const startDate =
        new Date(values.startTime);

      const endDate =
        new Date(values.endTime);

      const request: AuctionFormRequest = {
        title: values.title,

        description: values.description,

        startingPrice:
          Number(values.startingPrice),

        minimumBidIncrement:
          Number(values.minimumBidIncrement),

        startTime:
          startDate.toISOString(),

        endTime:
          endDate.toISOString(),
      };

      try {
        if (editing && auctionId) {
          await updateMutation.mutateAsync({
            auctionId,
            request,
          });

          navigate("/admin/auctions");

          return;
        }

        const createdAuction =
          await createMutation.mutateAsync(
            request,
          );

        navigate(
          `/admin/auctions/${createdAuction.id}/images`,
          {
            state: {
              message:
                "Auction created. You can now upload its images.",
            },
          },
        );
      } catch {
        // Error is displayed through mutation state.
      }
    },
  );

  /* ========================================
     Loading State
     ======================================== */

  if (editing && auctionQuery.isPending) {
    return (
      <AdminLayout>
        <section className="auction-form-page">
          <div
            className="auction-editor-loading"
            role="status"
          >
            <LoaderCircle
              className="auction-editor-spinner"
              size={34}
              aria-hidden="true"
            />

            <p>Loading auction...</p>
          </div>
        </section>
      </AdminLayout>
    );
  }

  /* ========================================
     Load Error
     ======================================== */

  if (
    editing &&
    (auctionQuery.isError || !auction)
  ) {
    return (
      <AdminLayout>
        <AuctionEditorState
          title="Unable to load auction"
          message={
            auctionLoadError ||
            "Auction could not be loaded."
          }
        />
      </AdminLayout>
    );
  }

  /* ========================================
     Auction No Longer Editable
     ======================================== */

  if (editing && !auctionIsEditable) {
    return (
      <AdminLayout>
        <AuctionEditorState
          title="Auction cannot be edited"
          message="This auction can no longer be edited."
        />
      </AdminLayout>
    );
  }

  /* ========================================
     Auction Editor
     ======================================== */

  return (
    <AdminLayout>
      <section className="auction-form-page">

        {/* Back Navigation */}

        <Link
          className="auction-editor-back"
          to="/admin/auctions"
        >
          <ArrowLeft
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          Back to auctions
        </Link>

        {/* Page Header */}

        <header className="auction-form-page-header">
          <div>
            <p className="auction-editor-eyebrow">
              Auction management
            </p>

            <h1>
              {editing
                ? "Edit auction."
                : "Create auction."}
            </h1>

            <p className="auction-editor-description">
              {editing
                ? "Update the item information, pricing and auction schedule."
                : "Provide the item details, pricing and auction schedule."}
            </p>
          </div>

          <div
            className="auction-editor-header-icon"
            aria-hidden="true"
          >
            {editing ? (
              <Save
                size={28}
                strokeWidth={1.6}
              />
            ) : (
              <Package
                size={28}
                strokeWidth={1.6}
              />
            )}
          </div>
        </header>

        {/* =================================
            Auction Form
            ================================= */}

        <section className="auction-editor">
          <form
            className="auction-form"
            onSubmit={onSubmit}
            noValidate
          >

            {/* =================================
                Section 1 — Item Information
                ================================= */}

            <section className="auction-editor-section">
              <div className="auction-editor-section-header">
                <span className="auction-editor-section-icon">
                  <Package
                    size={23}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </span>

                <div>
                  <h2>Item information</h2>

                  <p>
                    Describe the item you're
                    putting up for auction.
                  </p>
                </div>
              </div>

              <div className="auction-editor-fields">

                {/* Auction Title */}

                <div className="auction-form-field auction-form-full">
                  <label htmlFor="auction-title">
                    Auction title

                    <span className="auction-required">
                      *
                    </span>
                  </label>

                  <input
                    id="auction-title"
                    type="text"
                    placeholder="e.g. Fujifilm X-T30 Mirrorless Camera"
                    maxLength={200}
                    disabled={busy}
                    aria-required="true"
                    aria-invalid={!!errors.title}
                    aria-describedby={
                      errors.title
                        ? "auction-title-error"
                        : "auction-title-help"
                    }
                    {...register("title")}
                  />

                  {errors.title ? (
                    <p
                      id="auction-title-error"
                      className="auction-editor-field-error"
                      role="alert"
                    >
                      {errors.title.message}
                    </p>
                  ) : (
                    <p
                      id="auction-title-help"
                      className="auction-editor-field-help"
                    >
                      Choose a clear, descriptive
                      title. Maximum 200 characters.
                    </p>
                  )}
                </div>

                {/* Description */}

                <div className="auction-form-field auction-form-full">
                  <label htmlFor="auction-description">
                    Description

                    <span className="auction-required">
                      *
                    </span>
                  </label>

                  <textarea
                    id="auction-description"
                    rows={6}
                    maxLength={5000}
                    placeholder="Describe the item, its condition, specifications and included accessories..."
                    disabled={busy}
                    aria-required="true"
                    aria-invalid={
                      !!errors.description
                    }
                    aria-describedby={
                      errors.description
                        ? "auction-description-error"
                        : "auction-description-help"
                    }
                    {...register("description")}
                  />

                  {errors.description ? (
                    <p
                      id="auction-description-error"
                      className="auction-editor-field-error"
                      role="alert"
                    >
                      {errors.description.message}
                    </p>
                  ) : (
                    <p
                      id="auction-description-help"
                      className="auction-editor-field-help"
                    >
                      Help bidders understand
                      exactly what they're bidding on.
                      Maximum 5,000 characters.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* =================================
                Section 2 — Pricing
                ================================= */}

            <section className="auction-editor-section">
              <div className="auction-editor-section-header">
                <span className="auction-editor-section-icon">
                  <Wallet
                    size={23}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </span>

                <div>
                  <h2>Pricing</h2>

                  <p>
                    Configure the starting price
                    and bidding increment.
                  </p>
                </div>
              </div>

              <div className="auction-editor-fields">

                {/* Starting Price */}

                <div className="auction-form-field">
                  <label htmlFor="starting-price">
                    Starting price

                    <span className="auction-required">
                      *
                    </span>
                  </label>

                  <div className="auction-editor-price-input">
                    <input
                      id="starting-price"
                      type="number"
                      min="0.01"
                      step="0.01"
                      inputMode="decimal"
                      placeholder="0.00"
                      disabled={busy}
                      aria-required="true"
                      aria-invalid={
                        !!errors.startingPrice
                      }
                      aria-describedby={
                        errors.startingPrice
                          ? "starting-price-error"
                          : "starting-price-help"
                      }
                      {...register("startingPrice")}
                    />

                    <span>MAD</span>
                  </div>

                  {errors.startingPrice ? (
                    <p
                      id="starting-price-error"
                      className="auction-editor-field-error"
                      role="alert"
                    >
                      {errors.startingPrice.message}
                    </p>
                  ) : (
                    <p
                      id="starting-price-help"
                      className="auction-editor-field-help"
                    >
                      The initial price of the auction.
                    </p>
                  )}
                </div>

                {/* Minimum Increment */}

                <div className="auction-form-field">
                  <label htmlFor="minimum-increment">
                    Minimum bid increment

                    <span className="auction-required">
                      *
                    </span>
                  </label>

                  <div className="auction-editor-price-input">
                    <input
                      id="minimum-increment"
                      type="number"
                      min="0.01"
                      step="0.01"
                      inputMode="decimal"
                      placeholder="0.00"
                      disabled={busy}
                      aria-required="true"
                      aria-invalid={
                        !!errors.minimumBidIncrement
                      }
                      aria-describedby={
                        errors.minimumBidIncrement
                          ? "minimum-increment-error"
                          : "minimum-increment-help"
                      }
                      {...register("minimumBidIncrement")}
                    />

                    <span>MAD</span>
                  </div>

                  {errors.minimumBidIncrement ? (
                    <p
                      id="minimum-increment-error"
                      className="auction-editor-field-error"
                      role="alert"
                    >
                      {
                        errors.minimumBidIncrement
                          .message
                      }
                    </p>
                  ) : (
                    <p
                      id="minimum-increment-help"
                      className="auction-editor-field-help"
                    >
                      Minimum increase required
                      for subsequent bids.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* =================================
                Section 3 — Schedule
                ================================= */}

            <section className="auction-editor-section">
              <div className="auction-editor-section-header">
                <span className="auction-editor-section-icon">
                  <CalendarDays
                    size={23}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </span>

                <div>
                  <h2>Auction schedule</h2>

                  <p>
                    Choose when bidding
                    begins and ends.
                  </p>
                </div>
              </div>

              <div className="auction-editor-fields">

                {/* Start Date */}

                <div className="auction-form-field">
                  <label htmlFor="start-time">
                    Start date and time

                    <span className="auction-required">
                      *
                    </span>
                  </label>

                  <input
                    id="start-time"
                    type="datetime-local"
                    disabled={busy}
                    aria-required="true"
                    aria-invalid={
                      !!errors.startTime
                    }
                    aria-describedby={
                      errors.startTime
                        ? "start-time-error"
                        : undefined
                    }
                    {...register("startTime")}
                  />

                  {errors.startTime && (
                    <p
                      id="start-time-error"
                      className="auction-editor-field-error"
                      role="alert"
                    >
                      {errors.startTime.message}
                    </p>
                  )}
                </div>

                {/* End Date */}

                <div className="auction-form-field">
                  <label htmlFor="end-time">
                    End date and time

                    <span className="auction-required">
                      *
                    </span>
                  </label>

                  <input
                    id="end-time"
                    type="datetime-local"
                    disabled={busy}
                    aria-required="true"
                    aria-invalid={
                      !!errors.endTime
                    }
                    aria-describedby={
                      errors.endTime
                        ? "end-time-error"
                        : undefined
                    }
                    {...register("endTime")}
                  />

                  {errors.endTime && (
                    <p
                      id="end-time-error"
                      className="auction-editor-field-error"
                      role="alert"
                    >
                      {errors.endTime.message}
                    </p>
                  )}
                </div>

                {/* Timezone Information */}

                <div className="auction-editor-note auction-form-full">
                  <Clock3
                    size={18}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <p>
                    Times are entered using your
                    computer's local timezone.
                  </p>
                </div>
              </div>
            </section>

            {/* =================================
                Creation Information
                ================================= */}

            {!editing && (
              <div className="auction-editor-next-step">
                <span className="auction-editor-next-icon">
                  <Images
                    size={23}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                </span>

                <div>
                  <strong>
                    Next step: auction images
                  </strong>

                  <p>
                    After creating your auction,
                    you'll be able to upload
                    its product images.
                  </p>
                </div>
              </div>
            )}

            {/* Error Feedback */}

            {displayedError && (
              <div
                className="auction-editor-error"
                role="alert"
              >
                <CircleAlert
                  size={20}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <p>{displayedError}</p>
              </div>
            )}

            {/* =================================
                Form Actions
                ================================= */}

            <div className="auction-form-actions">
              <p className="auction-editor-required-note">
                <span>*</span> Required fields
              </p>

              <div className="auction-editor-action-group">
                <Link
                  className="auction-editor-secondary-button"
                  to="/admin/auctions"
                >
                  Cancel
                </Link>

                <button
                  className="auction-editor-primary-button"
                  type="submit"
                  disabled={busy}
                >
                  {saving ? (
                    <LoaderCircle
                      className="auction-editor-spinner"
                      size={18}
                      aria-hidden="true"
                    />
                  ) : editing ? (
                    <Save
                      size={18}
                      strokeWidth={1.9}
                      aria-hidden="true"
                    />
                  ) : (
                    <Plus
                      size={19}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  )}

                  <span>
                    {saving
                      ? "Saving..."
                      : editing
                        ? "Save changes"
                        : "Create auction"}
                  </span>
                </button>
              </div>
            </div>
          </form>

          {/* =================================
              Existing Auction Image Manager
              ================================= */}

          {editing && auctionId && (
            <section className="auction-image-manager">
              <div className="auction-image-manager-header">
                <div className="auction-editor-section-header">
                  <span className="auction-editor-section-icon">
                    <Images
                      size={23}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </span>

                  <div>
                    <h2>Auction images</h2>

                    <p>
                      Manage product photos
                      and the primary image.
                    </p>
                  </div>
                </div>

                <span className="auction-editor-image-count">
                  {images.length} / 8 images
                </span>
              </div>

              {/* Upload Area */}

              <div className="auction-editor-upload-area">
                <span className="auction-editor-upload-icon">
                  <Upload
                    size={27}
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </span>

                <div className="auction-editor-upload-content">
                  <strong>
                    Upload product images
                  </strong>

                  <p>
                    JPEG, PNG or WebP.
                    Maximum 5 MB per image.
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  hidden
                  disabled={
                    busy ||
                    images.length >= 8 ||
                    imagesQuery.isPending ||
                    imagesQuery.isError
                  }
                  onChange={(event) =>
                    void handleImageSelection(event)
                  }
                />

                <button
                  className="auction-editor-secondary-button"
                  type="button"
                  disabled={
                    busy ||
                    images.length >= 8 ||
                    imagesQuery.isPending ||
                    imagesQuery.isError
                  }
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                >
                  {uploadMutation.isPending ? (
                    <LoaderCircle
                      className="auction-editor-spinner"
                      size={17}
                      aria-hidden="true"
                    />
                  ) : (
                    <Plus
                      size={18}
                      aria-hidden="true"
                    />
                  )}

                  {uploadMutation.isPending
                    ? "Uploading..."
                    : images.length >= 8
                      ? "Limit reached"
                      : "Select images"}
                </button>
              </div>

              {/* Image Loading State */}

              {imagesQuery.isPending ? (
                <div
                  className="auction-editor-images-loading"
                  role="status"
                >
                  <LoaderCircle
                    className="auction-editor-spinner"
                    size={24}
                    aria-hidden="true"
                  />

                  Loading images...
                </div>

              /* Image Error State */

              ) : imagesQuery.isError &&
                images.length === 0 ? (
                <div className="auction-images-empty">
                  <CircleAlert
                    size={30}
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />

                  <strong>
                    Unable to load images
                  </strong>

                  <p>{imageLoadError}</p>

                  <button
                    className="auction-editor-secondary-button"
                    type="button"
                    disabled={imagesQuery.isFetching}
                    onClick={() => {
                      void imagesQuery.refetch();
                    }}
                  >
                    Try again
                  </button>
                </div>

              /* Image Empty State */

              ) : images.length === 0 ? (
                <div className="auction-images-empty">
                  <ImageOff
                    size={30}
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />

                  <strong>
                    No images uploaded yet
                  </strong>

                  <p>
                    Add product photos to help
                    bidders discover your item.
                  </p>
                </div>

              /* Image Grid */

              ) : (
                <div className="auction-image-grid">
                  {images.map((image) => {
                    const settingPrimary =
                      setPrimaryMutation.isPending &&
                      setPrimaryMutation.variables
                        ?.imageId === image.id;

                    const deleting =
                      deleteImageMutation.isPending &&
                      deleteImageMutation.variables
                        ?.imageId === image.id;

                    return (
                      <article
                        key={image.id}
                        className={`auction-image-card ${
                          image.primaryImage
                            ? "auction-image-card-primary"
                            : ""
                        }`}
                      >
                        <div className="auction-editor-image-preview">
                          <img
                            src={resolveAuctionImageUrl(
                              image.url,
                            )}
                            alt={image.originalFilename}
                            loading="lazy"
                            decoding="async"
                          />

                          {image.primaryImage && (
                            <span className="auction-primary-badge">
                              <Star
                                size={13}
                                aria-hidden="true"
                              />

                              Primary
                            </span>
                          )}
                        </div>

                        <div className="auction-editor-image-name">
                          <span
                            title={image.originalFilename}
                          >
                            {image.originalFilename}
                          </span>
                        </div>

                        <div className="auction-image-card-footer">
                          {image.primaryImage ? (
                            <span className="auction-editor-primary-label">
                              <Check
                                size={15}
                                aria-hidden="true"
                              />

                              Main image
                            </span>
                          ) : (
                            <button
                              className="auction-editor-image-action"
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleSetPrimary(
                                  image.id,
                                )
                              }
                            >
                              {settingPrimary ? (
                                <LoaderCircle
                                  className="auction-editor-spinner"
                                  size={15}
                                  aria-hidden="true"
                                />
                              ) : (
                                <Star
                                  size={15}
                                  aria-hidden="true"
                                />
                              )}

                              {settingPrimary
                                ? "Updating..."
                                : "Set primary"}
                            </button>
                          )}

                          <button
                            className="auction-editor-image-delete"
                            type="button"
                            title="Delete image"
                            aria-label={`Delete ${image.originalFilename}`}
                            disabled={busy}
                            onClick={() =>
                              void handleDeleteImage(
                                image.id,
                              )
                            }
                          >
                            {deleting ? (
                              <LoaderCircle
                                className="auction-editor-spinner"
                                size={17}
                                aria-hidden="true"
                              />
                            ) : (
                              <Trash2
                                size={17}
                                strokeWidth={1.8}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <div className="auction-editor-image-note">
                <Info
                  size={16}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <p>
                  Image changes are saved immediately.
                  The primary image is used in
                  marketplace auction cards.
                </p>
              </div>
            </section>
          )}
        </section>
      </section>
    </AdminLayout>
  );
}

/* ========================================
   Editor Error State
   ======================================== */

interface AuctionEditorStateProps {
  title: string;
  message: string;
}

function AuctionEditorState({
  title,
  message,
}: AuctionEditorStateProps) {
  return (
    <section className="auction-form-page">
      <div className="auction-editor-state">
        <span className="auction-editor-state-icon">
          <CircleAlert
            size={34}
            strokeWidth={1.6}
            aria-hidden="true"
          />
        </span>

        <h1>{title}</h1>

        <p role="alert">{message}</p>

        <Link
          className="auction-editor-secondary-button"
          to="/admin/auctions"
        >
          <ArrowLeft
            size={17}
            aria-hidden="true"
          />

          Back to auctions
        </Link>
      </div>
    </section>
  );
}

export default AuctionFormPage;

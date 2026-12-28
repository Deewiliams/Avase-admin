import { useEffect, useState, type FormEvent } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  FileInput,
  Group,
  Image,
  Modal,
  NumberInput,
  Paper,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconPhoto,
  IconPlus,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react";
import axios from "axios";

import { advertService } from "./advert-service";
import type { Advert, AdvertMutationResponse } from "./advert-types";

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }

  return error instanceof Error ? error.message : fallback;
}

function ensureSuccess(response: AdvertMutationResponse, fallback: string) {
  if (!response.success) {
    throw new Error(response.message || fallback);
  }
}

export default function AdvertsPage() {
  const [adverts, setAdverts] = useState<Advert[]>([]);
  const [image, setImage] = useState<File | null>(null);
  const [altText, setAltText] = useState("");
  const [displayOrder, setDisplayOrder] = useState<number | string>(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [advertToDelete, setAdvertToDelete] = useState<Advert | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadAdverts = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await advertService.getAll();
        console.log("Adverts response:", response); // Debugging line

        if (!response.success || !response.data?.adverts) {
          throw new Error(response.message || "Unable to load adverts.");
        }

        if (active) {
          setAdverts(response.data.adverts);
        }
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError, "Unable to load adverts."));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadAdverts();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const refreshAdverts = () => setRefreshKey((current) => current + 1);

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!image) {
      notifications.show({
        title: "Image required",
        message: "Choose an image to upload.",
        color: "red",
      });
      return;
    }

    const order = Number(displayOrder);
    if (!Number.isInteger(order) || order < 0) {
      notifications.show({
        title: "Invalid display order",
        message: "Enter a whole number greater than or equal to zero.",
        color: "red",
      });
      return;
    }

    const formData = new FormData();
    formData.append("image", image);
    if (altText.trim()) formData.append("altText", altText.trim());
    formData.append("displayOrder", String(order));

    try {
      setIsUploading(true);
      const response = await advertService.create(formData);
      ensureSuccess(response, "Unable to upload advert.");
      setImage(null);
      setAltText("");
      setDisplayOrder(0);
      refreshAdverts();
      notifications.show({
        title: "Advert uploaded",
        message: "The image was added successfully.",
        color: "green",
      });
    } catch (uploadError) {
      notifications.show({
        title: "Upload failed",
        message: getErrorMessage(uploadError, "Unable to upload advert."),
        color: "red",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleStatusChange = async (advert: Advert) => {
    try {
      setBusyId(advert._id);
      const response = await advertService.updateStatus(
        advert._id,
        !advert.isActive,
      );
      ensureSuccess(response, "Unable to update advert status.");
      refreshAdverts();
    } catch (statusError) {
      notifications.show({
        title: "Status update failed",
        message: getErrorMessage(
          statusError,
          "Unable to update advert status.",
        ),
        color: "red",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!advertToDelete) return;

    try {
      setBusyId(advertToDelete._id);
      const response = await advertService.remove(advertToDelete._id);
      ensureSuccess(response, "Unable to delete advert.");
      setAdvertToDelete(null);
      refreshAdverts();
      notifications.show({
        title: "Advert deleted",
        message: "The advert image was removed.",
        color: "green",
      });
    } catch (deleteError) {
      notifications.show({
        title: "Delete failed",
        message: getErrorMessage(deleteError, "Unable to delete advert."),
        color: "red",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <Stack gap={5}>
          <Text size="xs" fw={700} c="#B18C52">
            CONTENT MANAGEMENT
          </Text>
          <Title order={2} c="#18242C">
            Adverts
          </Title>
          <Text size="sm" c="dimmed">
            Upload and manage the promotional images shown on the website.
          </Text>
        </Stack>
        <Button
          variant="light"
          color="dark"
          leftSection={<IconRefresh size={16} />}
          onClick={refreshAdverts}
          loading={isLoading}
        >
          Refresh
        </Button>
      </Group>

      <Paper component="form" onSubmit={handleUpload} p="md" radius="lg" withBorder>
        <Stack gap="md">
          <Title order={4} c="#18242C">
            Upload advert image
          </Title>
          <Group align="flex-end">
            <FileInput
              label="Image"
              placeholder="Choose an image"
              accept="image/*"
              value={image}
              onChange={setImage}
              required
              style={{ flex: "2 1 260px" }}
            />
            <TextInput
              label="Alt text"
              placeholder="Describe the image"
              value={altText}
              onChange={(event) => setAltText(event.currentTarget.value)}
              style={{ flex: "2 1 220px" }}
            />
            <NumberInput
              label="Display order"
              min={0}
              allowDecimal={false}
              value={displayOrder}
              onChange={setDisplayOrder}
              style={{ flex: "1 1 140px" }}
            />
            <Button
              type="submit"
              color="dark"
              leftSection={<IconPlus size={17} />}
              loading={isUploading}
            >
              Upload
            </Button>
          </Group>
        </Stack>
      </Paper>

      <Paper radius="lg" withBorder style={{ overflow: "hidden" }}>
        <Group justify="space-between" p="md">
          <Stack gap={3}>
            <Title order={4} c="#18242C">
              Advert images
            </Title>
            <Text size="xs" c="dimmed">
              {adverts.length} advert{adverts.length === 1 ? "" : "s"}
            </Text>
          </Stack>
        </Group>

        {error && (
          <Paper mx="md" mb="md" p="md" radius="md" bg="#FFF1F0">
            <Group justify="space-between">
              <Text size="sm" c="red">
                {error}
              </Text>
              <Button size="xs" color="red" variant="light" onClick={refreshAdverts}>
                Retry
              </Button>
            </Group>
          </Paper>
        )}

        <Table.ScrollContainer minWidth={720}>
          <Table verticalSpacing="md" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Image</Table.Th>
                <Table.Th>Alt text</Table.Th>
                <Table.Th>Display order</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Added</Table.Th>
                <Table.Th>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {isLoading ? (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Text ta="center" c="dimmed" py="xl">
                      Loading adverts...
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : adverts.length > 0 ? (
                adverts.map((advert) => (
                  <Table.Tr key={advert._id}>
                    <Table.Td>
                      <Image
                        src={advert.image.url}
                        alt={advert.altText || "Advert image"}
                        w={120}
                        h={72}
                        radius="md"
                        fit="cover"
                      />
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" maw={220} lineClamp={2}>
                        {advert.altText || "—"}
                      </Text>
                    </Table.Td>
                    <Table.Td>{advert.displayOrder}</Table.Td>
                    <Table.Td>
                      <Badge
                        color={advert.isActive ? "green" : "gray"}
                        variant="light"
                      >
                        {advert.isActive ? "Active" : "Hidden"}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" c="dimmed">
                        {new Date(advert.createdAt).toLocaleDateString("en-ZM")}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs" wrap="nowrap">
                        <Button
                          size="xs"
                          variant="light"
                          color={advert.isActive ? "gray" : "green"}
                          loading={busyId === advert._id}
                          onClick={() => void handleStatusChange(advert)}
                        >
                          {advert.isActive ? "Hide" : "Activate"}
                        </Button>
                        <ActionIcon
                          variant="light"
                          color="red"
                          aria-label="Delete advert"
                          disabled={busyId === advert._id}
                          onClick={() => setAdvertToDelete(advert)}
                        >
                          <IconTrash size={17} />
                        </ActionIcon>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))
              ) : (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Stack align="center" py={45} gap="sm">
                      <IconPhoto size={38} color="#ADB5BD" />
                      <Text fw={600} c="#18242C">
                        No adverts yet
                      </Text>
                      <Text size="sm" c="dimmed">
                        Upload an image to add the first advert.
                      </Text>
                    </Stack>
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <Modal
        opened={advertToDelete !== null}
        onClose={() => setAdvertToDelete(null)}
        title="Delete advert?"
        centered
      >
        <Stack gap="md">
          <Text size="sm">
            This will permanently remove the advert image. This action cannot be
            undone.
          </Text>
          <Group justify="flex-end">
            <Button
              variant="default"
              onClick={() => setAdvertToDelete(null)}
              disabled={busyId !== null}
            >
              Cancel
            </Button>
            <Button color="red" onClick={() => void handleDelete()} loading={busyId !== null}>
              Delete
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}

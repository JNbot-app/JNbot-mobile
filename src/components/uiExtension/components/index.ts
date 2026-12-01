import type { ComponentType } from "react";
import type { UiComponent } from "../../../generated/client-contract/uiExtension";
import type { UiComponentProps } from "../UiView";
import { Card, Collapse, Divider, Grid, Stack, Tabs } from "./layout";
import {
  Alert,
  Details,
  Empty,
  Icon,
  Image,
  List,
  Loading,
  McItem,
  McText,
  PlayerHead,
  PlayerName,
  PlayerSkin,
  Progress,
  Stat,
  Table,
  Tag,
  Text,
  Title,
  Tooltip,
} from "./display";
import { Button, Input, Link, NumberInput, Segmented, Select, Slider, Switch } from "./inputs";
import { Chart } from "./Chart";

/** Native renderer for every component in the catalog (desktop: renderer/components/uiExtension). */
export const RENDERERS: Record<UiComponent, ComponentType<UiComponentProps>> = {
  Stack, Grid, Card, Tabs, Collapse, Divider,
  Text, Title, McText, Stat, Tag, Alert, Progress, Details, Table, List, Chart, Image, Icon,
  McItem, PlayerHead, PlayerSkin, PlayerName, Empty, Loading, Tooltip,
  Button, Link, Input, NumberInput, Slider, Select, Switch, Segmented,
};
